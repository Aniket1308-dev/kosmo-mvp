import { createClient } from '@/lib/supabase/server'

export const ATTENDANCE_THRESHOLD = 75

function first<T>(v: T | T[] | null | undefined): T | null {
  return Array.isArray(v) ? (v[0] ?? null) : (v ?? null)
}

// ---------- Attendance ----------

export type SubjectAttendance = {
  subjectId: string
  subjectName: string
  present: number
  total: number
  percent: number // rounded to 1 decimal, for display only
  isDanger: boolean
}

type AttendanceRow = {
  subject_id: string
  status: string
  subjects: { name: string } | { name: string }[] | null
}

export async function getSubjectAttendance(): Promise<SubjectAttendance[]> {
  const supabase = await createClient()

  // RLS already limits this to the logged-in student's own rows
  const { data, error } = await supabase
    .from('attendance')
    .select('subject_id, status, subjects(name)')

  if (error) throw new Error(error.message)

  const bySubject = new Map<string, { name: string; present: number; total: number }>()

  for (const row of (data ?? []) as unknown as AttendanceRow[]) {
    const subj = first(row.subjects)
    const entry = bySubject.get(row.subject_id) ?? {
      name: subj?.name ?? 'Unknown',
      present: 0,
      total: 0,
    }
    entry.total += 1
    if (row.status === 'present') entry.present += 1
    bySubject.set(row.subject_id, entry)
  }

  return Array.from(bySubject.entries()).map(([subjectId, e]) => {
    const raw = e.total === 0 ? 0 : (e.present * 100) / e.total
    return {
      subjectId,
      subjectName: e.name,
      present: e.present,
      total: e.total,
      percent: Math.round(raw * 10) / 10,
      isDanger: raw < ATTENDANCE_THRESHOLD, // strictly <, so exactly 75.0 is NOT flagged
    }
  })
}

// ---------- Pending assignments ----------

export type PendingAssignment = {
  id: string
  title: string
  dueDate: string | null
}

type PendingRow = {
  id: string
  assignments:
    | { title: string; due_date: string | null }
    | { title: string; due_date: string | null }[]
    | null
}

export async function getPendingAssignments(): Promise<PendingAssignment[]> {
  const supabase = await createClient()

  // RLS limits this to the logged-in student's own submissions
  const { data, error } = await supabase
    .from('assignment_submissions')
    .select('id, assignments(title, due_date)')
    .eq('status', 'pending')

  if (error) throw new Error(error.message)

  return ((data ?? []) as unknown as PendingRow[]).map((row) => {
    const a = first(row.assignments)
    return { id: row.id, title: a?.title ?? 'Untitled', dueDate: a?.due_date ?? null }
  })
}

// ---------- Fees ----------

export type FeesSummary = {
  pendingCount: number
  pendingAmount: number
  overdueCount: number
}

type FeeRow = { amount: number | string; due_date: string | null }

export async function getFeesSummary(): Promise<FeesSummary> {
  const supabase = await createClient()

  const { data, error } = await supabase
    .from('fees')
    .select('amount, due_date')
    .eq('status', 'pending')

  if (error) throw new Error(error.message)

  const today = new Date().toISOString().slice(0, 10) // YYYY-MM-DD
  const rows = (data ?? []) as unknown as FeeRow[]

  return {
    pendingCount: rows.length,
    pendingAmount: rows.reduce((sum, r) => sum + Number(r.amount), 0),
    overdueCount: rows.filter((r) => r.due_date !== null && r.due_date < today).length,
  }
}