import { createClient } from '@/lib/supabase/server'

export const ATTENDANCE_THRESHOLD = 75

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
    const subj = Array.isArray(row.subjects) ? row.subjects[0] : row.subjects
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