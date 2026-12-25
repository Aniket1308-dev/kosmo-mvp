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

// ---------- Latest results ----------

export type LatestResult = {
  subjectId: string
  examName: string
  percent: number // rounded to 1 decimal, for display only
}

type ResultRow = {
  subject_id: string
  exam_name: string
  marks_obtained: number | string
  max_marks: number | string
  created_at: string
}

export async function getLatestResults(): Promise<LatestResult[]> {
  const supabase = await createClient()

  // RLS limits this to the logged-in student's own rows
  const { data, error } = await supabase
    .from('results')
    .select('subject_id, exam_name, marks_obtained, max_marks, created_at')
    .order('created_at', { ascending: false })

  if (error) throw new Error(error.message)

  // Newest first, so the first row we see per subject is its latest result
  const latest = new Map<string, LatestResult>()

  for (const row of (data ?? []) as unknown as ResultRow[]) {
    if (latest.has(row.subject_id)) continue
    const max = Number(row.max_marks)
    const raw = max === 0 ? 0 : (Number(row.marks_obtained) * 100) / max
    latest.set(row.subject_id, {
      subjectId: row.subject_id,
      examName: row.exam_name,
      percent: Math.round(raw * 10) / 10,
    })
  }

  return Array.from(latest.values())
}

// ---------- Success Outline (KOSMO ID) ----------

export type StudentFeeRecord = {
  id: string
  feeType: string
  amount: number
  dueDate: string | null
  status: string
}

export type StudentInternship = {
  id: string
  title: string
  organization: string
  startDate: string | null
  endDate: string | null
  status: string
}

export type SubjectGrowth = {
  subjectId: string
  subjectName: string
  exams: {
    examName: string
    marksObtained: number
    maxMarks: number
    percent: number
  }[]
  delta: number | null
}

export type StudentGuardian = {
  name: string
  relation: string
  phone: string | null
}

export type StudentOutline = {
  kosmoId: string
  fullName: string
  classLevel: number | null
  phone: string | null
  address: string | null
  guardians: StudentGuardian[]
  subjectGrowth: SubjectGrowth[]
  fees: StudentFeeRecord[]
  internships: StudentInternship[]
}

type OutlineResultRow = {
  subject_id: string
  exam_name: string
  marks_obtained: number | string
  max_marks: number | string
  created_at: string
  subjects: { name: string } | { name: string }[] | null
}

export async function getStudentOutline(): Promise<StudentOutline> {
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  const [profileRes, studentRes, resultsRes, feesRes, internshipsRes] = await Promise.all([
    user
      ? supabase.from('profiles').select('full_name, kosmo_id').eq('id', user.id).maybeSingle()
      : Promise.resolve({ data: null }),
    user
      ? supabase
          .from('students')
          .select('id, name, phone, class_level, address')
          .eq('profile_id', user.id)
          .maybeSingle()
      : Promise.resolve({ data: null }),
    supabase
      .from('results')
      .select('subject_id, exam_name, marks_obtained, max_marks, created_at, subjects(name)')
      .order('created_at', { ascending: true }),
    supabase
      .from('fees')
      .select('id, fee_type, amount, due_date, status')
      .order('due_date', { ascending: true }),
    supabase
      .from('internships')
      .select('id, title, organization, start_date, end_date, status')
      .order('start_date', { ascending: false }),
  ])

  const student = studentRes.data
  const { data: guardianRows } = student
    ? await supabase
        .from('guardians')
        .select('name, relation, phone')
        .eq('student_id', student.id)
    : { data: [] }

  const growthMap = new Map<string, { name: string; exams: SubjectGrowth['exams'] }>()
  for (const row of (resultsRes.data ?? []) as unknown as OutlineResultRow[]) {
    const subj = first(row.subjects)
    const entry = growthMap.get(row.subject_id) ?? {
      name: subj?.name ?? 'Unknown',
      exams: [],
    }
    const max = Number(row.max_marks)
    const marks = Number(row.marks_obtained)
    const percent = max === 0 ? 0 : Math.round((marks * 1000) / max) / 10
    entry.exams.push({
      examName: row.exam_name,
      marksObtained: marks,
      maxMarks: max,
      percent,
    })
    growthMap.set(row.subject_id, entry)
  }

  const subjectGrowth: SubjectGrowth[] = Array.from(growthMap.entries()).map(
    ([subjectId, entry]) => {
      const len = entry.exams.length
      const delta =
        len >= 2
          ? Math.round((entry.exams[len - 1].percent - entry.exams[0].percent) * 10) / 10
          : null
      return {
        subjectId,
        subjectName: entry.name,
        exams: entry.exams,
        delta,
      }
    }
  )

  return {
    kosmoId: profileRes.data?.kosmo_id ?? 'Not assigned',
    fullName: student?.name ?? profileRes.data?.full_name ?? 'Student',
    classLevel: student?.class_level ?? null,
    phone: student?.phone ?? null,
    address: student?.address ?? null,
    guardians: (guardianRows ?? []).map((g) => ({
      name: g.name,
      relation: g.relation,
      phone: g.phone ?? null,
    })),
    subjectGrowth,
    fees: (feesRes.data ?? []).map((f) => ({
      id: f.id,
      feeType: f.fee_type,
      amount: Number(f.amount),
      dueDate: f.due_date ?? null,
      status: f.status,
    })),
    internships: (internshipsRes.data ?? []).map((i) => ({
      id: i.id,
      title: i.title,
      organization: i.organization,
      startDate: i.start_date ?? null,
      endDate: i.end_date ?? null,
      status: i.status,
    })),
  }
}