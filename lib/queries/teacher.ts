import { createClient } from '@/lib/supabase/server'

export const ATTENDANCE_THRESHOLD = 75
export const MAX_SUBJECT_CAPACITY = 4 // simple MVP capacity baseline per teacher

function first<T>(v: T | T[] | null | undefined): T | null {
  return Array.isArray(v) ? (v[0] ?? null) : (v ?? null)
}

export type TeacherSubjectSummary = {
  id: string
  name: string
  classLevel: number
  studentCount: number
  attendancePercent: number
  avgResultPercent: number | null
  assignmentCount: number
  pendingReviewCount: number
  belowThresholdCount: number
}

export type TeacherAttendanceAlert = {
  studentId: string
  studentName: string
  subjectId: string
  subjectName: string
  present: number
  total: number
  percent: number
}

export type TeacherOverview = {
  teacherName: string
  qualification: string | null
  specialization: string | null
  subjects: TeacherSubjectSummary[]
  totalStudents: number
  overallAttendance: number
  pendingReviews: number
  workloadPercent: number
  alerts: TeacherAttendanceAlert[]
}

async function getCurrentTeacherSubjects() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return { supabase, teacher: null, subjects: [] as { id: string; name: string; class_level: number }[] }
  }

  const { data: teacher } = await supabase
    .from('teachers')
    .select('id, name, qualification, specialization')
    .eq('profile_id', user.id)
    .maybeSingle()

  if (!teacher) {
    return { supabase, teacher: null, subjects: [] as { id: string; name: string; class_level: number }[] }
  }

  const { data: subjects } = await supabase
    .from('subjects')
    .select('id, name, class_level')
    .eq('teacher_id', teacher.id)
    .order('name', { ascending: true })

  return {
    supabase,
    teacher,
    subjects: (subjects ?? []) as { id: string; name: string; class_level: number }[],
  }
}

export async function getTeacherOverview(): Promise<TeacherOverview> {
  const { supabase, teacher, subjects } = await getCurrentTeacherSubjects()

  if (!teacher || subjects.length === 0) {
    return {
      teacherName: teacher?.name ?? 'Teacher',
      qualification: teacher?.qualification ?? null,
      specialization: teacher?.specialization ?? null,
      subjects: [],
      totalStudents: 0,
      overallAttendance: 0,
      pendingReviews: 0,
      workloadPercent: 0,
      alerts: [],
    }
  }

  const subjectIds = subjects.map((s) => s.id)
  const classLevels = Array.from(new Set(subjects.map((s) => s.class_level)))

  const [studentsRes, attendanceRes, assignmentsRes, resultsRes] = await Promise.all([
    supabase
      .from('students')
      .select('id, name, class_level')
      .in('class_level', classLevels)
      .order('name', { ascending: true }),
    supabase
      .from('attendance')
      .select('student_id, subject_id, status')
      .in('subject_id', subjectIds),
    supabase
      .from('assignments')
      .select('id, subject_id, assignment_submissions(id, status)')
      .in('subject_id', subjectIds),
    supabase
      .from('results')
      .select('subject_id, student_id, marks_obtained, max_marks, created_at')
      .in('subject_id', subjectIds)
      .order('created_at', { ascending: false }),
  ])

  const students = (studentsRes.data ?? []) as { id: string; name: string; class_level: number }[]
  const studentNameMap = new Map(students.map((s) => [s.id, s.name]))
  const subjectNameMap = new Map(subjects.map((s) => [s.id, s.name]))

  // Per-subject & per-student attendance
  const subjAtt = new Map<string, { present: number; total: number }>()
  const pairAtt = new Map<string, { present: number; total: number; studentId: string; subjectId: string }>()
  let totalPresent = 0
  let totalSessions = 0

  for (const row of attendanceRes.data ?? []) {
    const sEntry = subjAtt.get(row.subject_id) ?? { present: 0, total: 0 }
    sEntry.total += 1
    totalSessions += 1
    if (row.status === 'present') {
      sEntry.present += 1
      totalPresent += 1
    }
    subjAtt.set(row.subject_id, sEntry)

    const key = `${row.subject_id}:${row.student_id}`
    const pEntry = pairAtt.get(key) ?? {
      present: 0,
      total: 0,
      studentId: row.student_id,
      subjectId: row.subject_id,
    }
    pEntry.total += 1
    if (row.status === 'present') pEntry.present += 1
    pairAtt.set(key, pEntry)
  }

  const alerts: TeacherAttendanceAlert[] = []
  const belowBySubject = new Map<string, number>()

  for (const p of Array.from(pairAtt.values())) {
    const raw = p.total === 0 ? 0 : (p.present * 100) / p.total
    if (raw < ATTENDANCE_THRESHOLD) {
      belowBySubject.set(p.subjectId, (belowBySubject.get(p.subjectId) ?? 0) + 1)
      alerts.push({
        studentId: p.studentId,
        studentName: studentNameMap.get(p.studentId) ?? 'Student',
        subjectId: p.subjectId,
        subjectName: subjectNameMap.get(p.subjectId) ?? 'Subject',
        present: p.present,
        total: p.total,
        percent: Math.round(raw * 10) / 10,
      })
    }
  }
  alerts.sort((a, b) => a.percent - b.percent)

  // Assignments & pending reviews (submitted/late awaiting grade)
  const assignCount = new Map<string, number>()
  const reviewCount = new Map<string, number>()
  let totalPendingReviews = 0

  type AssignmentJoinRow = {
    id: string
    subject_id: string
    assignment_submissions: { id: string; status: string }[] | null
  }

  for (const a of (assignmentsRes.data ?? []) as unknown as AssignmentJoinRow[]) {
    assignCount.set(a.subject_id, (assignCount.get(a.subject_id) ?? 0) + 1)
    const subs = a.assignment_submissions ?? []
    const awaiting = subs.filter((s) => s.status === 'submitted' || s.status === 'late').length
    reviewCount.set(a.subject_id, (reviewCount.get(a.subject_id) ?? 0) + awaiting)
    totalPendingReviews += awaiting
  }

  // Latest result per (subject, student) -> subject avg
  const seenResult = new Set<string>()
  const subjResultAgg = new Map<string, { sum: number; count: number }>()
  for (const r of resultsRes.data ?? []) {
    const key = `${r.subject_id}:${r.student_id}`
    if (seenResult.has(key)) continue
    seenResult.add(key)
    const max = Number(r.max_marks)
    if (max <= 0) continue
    const pct = (Number(r.marks_obtained) * 100) / max
    const entry = subjResultAgg.get(r.subject_id) ?? { sum: 0, count: 0 }
    entry.sum += pct
    entry.count += 1
    subjResultAgg.set(r.subject_id, entry)
  }

  const subjectSummaries: TeacherSubjectSummary[] = subjects.map((s) => {
    const att = subjAtt.get(s.id) ?? { present: 0, total: 0 }
    const attPct = att.total === 0 ? 0 : Math.round((att.present * 1000) / att.total) / 10
    const res = subjResultAgg.get(s.id)
    const avgRes = res && res.count > 0 ? Math.round((res.sum / res.count) * 10) / 10 : null

    return {
      id: s.id,
      name: s.name,
      classLevel: s.class_level,
      studentCount: students.filter((st) => st.class_level === s.class_level).length,
      attendancePercent: attPct,
      avgResultPercent: avgRes,
      assignmentCount: assignCount.get(s.id) ?? 0,
      pendingReviewCount: reviewCount.get(s.id) ?? 0,
      belowThresholdCount: belowBySubject.get(s.id) ?? 0,
    }
  })

  return {
    teacherName: teacher.name,
    qualification: teacher.qualification ?? null,
    specialization: teacher.specialization ?? null,
    subjects: subjectSummaries,
    totalStudents: students.length,
    overallAttendance:
      totalSessions === 0 ? 0 : Math.round((totalPresent * 1000) / totalSessions) / 10,
    pendingReviews: totalPendingReviews,
    workloadPercent: Math.min(100, Math.round((subjects.length / MAX_SUBJECT_CAPACITY) * 100)),
    alerts,
  }
}

export type AttendanceFormData = {
  subjects: { id: string; name: string; classLevel: number }[]
  students: { id: string; name: string; classLevel: number }[]
  existing: Record<string, Record<string, Record<string, 'present' | 'absent'>>>
  // existing[subjectId][date][studentId] = status
}

export async function getTeacherAttendanceData(): Promise<AttendanceFormData> {
  const { supabase, subjects } = await getCurrentTeacherSubjects()
  if (subjects.length === 0) {
    return { subjects: [], students: [], existing: {} }
  }

  const subjectIds = subjects.map((s) => s.id)
  const classLevels = Array.from(new Set(subjects.map((s) => s.class_level)))

  const [studentsRes, attendanceRes] = await Promise.all([
    supabase
      .from('students')
      .select('id, name, class_level')
      .in('class_level', classLevels)
      .order('name', { ascending: true }),
    supabase
      .from('attendance')
      .select('subject_id, student_id, date, status')
      .in('subject_id', subjectIds)
      .order('date', { ascending: false }),
  ])

  const existing: AttendanceFormData['existing'] = {}
  for (const row of attendanceRes.data ?? []) {
    if (!existing[row.subject_id]) existing[row.subject_id] = {}
    if (!existing[row.subject_id][row.date]) existing[row.subject_id][row.date] = {}
    existing[row.subject_id][row.date][row.student_id] =
      row.status === 'absent' ? 'absent' : 'present'
  }

  return {
    subjects: subjects.map((s) => ({ id: s.id, name: s.name, classLevel: s.class_level })),
    students: (studentsRes.data ?? []).map((st) => ({
      id: st.id,
      name: st.name,
      classLevel: st.class_level,
    })),
    existing,
  }
}

export type TeacherAssignmentItem = {
  id: string
  subjectId: string
  subjectName: string
  title: string
  description: string | null
  dueDate: string | null
  submissions: {
    id: string
    studentId: string
    studentName: string
    status: string
    marks: number | null
  }[]
}

export async function getTeacherAssignmentsData(): Promise<{
  subjects: { id: string; name: string; classLevel: number }[]
  assignments: TeacherAssignmentItem[]
}> {
  const { supabase, subjects } = await getCurrentTeacherSubjects()
  if (subjects.length === 0) {
    return { subjects: [], assignments: [] }
  }

  const subjectIds = subjects.map((s) => s.id)
  const subjectNameMap = new Map(subjects.map((s) => [s.id, s.name]))

  const { data } = await supabase
    .from('assignments')
    .select(
      'id, subject_id, title, description, due_date, assignment_submissions(id, student_id, status, marks, students(name))'
    )
    .in('subject_id', subjectIds)
    .order('due_date', { ascending: false })

  type RawSub = {
    id: string
    student_id: string
    status: string
    marks: number | string | null
    students: { name: string } | { name: string }[] | null
  }
  type RawAssignment = {
    id: string
    subject_id: string
    title: string
    description: string | null
    due_date: string | null
    assignment_submissions: RawSub[] | null
  }

  const assignments: TeacherAssignmentItem[] = ((data ?? []) as unknown as RawAssignment[]).map(
    (a) => ({
      id: a.id,
      subjectId: a.subject_id,
      subjectName: subjectNameMap.get(a.subject_id) ?? 'Subject',
      title: a.title,
      description: a.description ?? null,
      dueDate: a.due_date ?? null,
      submissions: (a.assignment_submissions ?? [])
        .map((sub) => ({
          id: sub.id,
          studentId: sub.student_id,
          studentName: first(sub.students)?.name ?? 'Student',
          status: sub.status,
          marks: sub.marks === null || sub.marks === undefined ? null : Number(sub.marks),
        }))
        .sort((x, y) => x.studentName.localeCompare(y.studentName)),
    })
  )

  return {
    subjects: subjects.map((s) => ({ id: s.id, name: s.name, classLevel: s.class_level })),
    assignments,
  }
}
