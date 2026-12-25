import { createClient } from '@/lib/supabase/server'

export const ATTENDANCE_THRESHOLD = 75
const MAX_SUBJECT_CAPACITY = 4

export type CriticalAlert = {
  id: string
  category: 'attendance' | 'fees'
  title: string
  detail: string
  badge: string
}

export type HeatmapStudentRow = {
  studentId: string
  studentName: string
  scores: Record<string, number | null> // subjectId -> latest exam %
}

export type HodDashboard = {
  totalStudents: number
  totalTeachers: number
  totalSubjects: number
  overallAttendance: number
  latestDayAttendance: number | null
  previousDayAttendance: number | null
  latestDayLabel: string | null
  feesCollected: number
  feesPending: number
  feesTotal: number
  feesCollectedPercent: number
  overdueFeesCount: number
  alerts: CriticalAlert[]
  heatmapSubjects: { id: string; name: string }[]
  heatmapRows: HeatmapStudentRow[]
  compliancePercent: number
  guardianCoverageCount: number
  internshipsCount: number
}

export async function getHodDashboard(): Promise<HodDashboard> {
  const supabase = await createClient()
  const today = new Date().toISOString().slice(0, 10)

  const [
    studentsRes,
    teachersRes,
    subjectsRes,
    attendanceRes,
    feesRes,
    resultsRes,
    guardiansRes,
    internshipsRes,
  ] = await Promise.all([
    supabase.from('students').select('id, name, class_level').order('name', { ascending: true }),
    supabase.from('teachers').select('id, name'),
    supabase.from('subjects').select('id, name').order('name', { ascending: true }),
    supabase.from('attendance').select('student_id, subject_id, date, status'),
    supabase.from('fees').select('id, student_id, fee_type, amount, due_date, status'),
    supabase
      .from('results')
      .select('student_id, subject_id, marks_obtained, max_marks, created_at')
      .order('created_at', { ascending: false }),
    supabase.from('guardians').select('student_id'),
    supabase.from('internships').select('id'),
  ])

  const students = studentsRes.data ?? []
  const teachers = teachersRes.data ?? []
  const subjects = subjectsRes.data ?? []
  const attendance = attendanceRes.data ?? []
  const fees = feesRes.data ?? []
  const results = resultsRes.data ?? []
  const guardians = guardiansRes.data ?? []
  const internships = internshipsRes.data ?? []

  const studentNameMap = new Map(students.map((s) => [s.id, s.name]))
  const subjectNameMap = new Map(subjects.map((s) => [s.id, s.name]))

  // Attendance: overall, latest vs previous day, and <75% alerts
  let totalPresent = 0
  const byDate = new Map<string, { present: number; total: number }>()
  const pairAtt = new Map<string, { studentId: string; subjectId: string; present: number; total: number }>()

  for (const row of attendance) {
    const isPresent = row.status === 'present'
    if (isPresent) totalPresent += 1

    const dEntry = byDate.get(row.date) ?? { present: 0, total: 0 }
    dEntry.total += 1
    if (isPresent) dEntry.present += 1
    byDate.set(row.date, dEntry)

    const key = `${row.student_id}:${row.subject_id}`
    const pEntry = pairAtt.get(key) ?? {
      studentId: row.student_id,
      subjectId: row.subject_id,
      present: 0,
      total: 0,
    }
    pEntry.total += 1
    if (isPresent) pEntry.present += 1
    pairAtt.set(key, pEntry)
  }

  const sortedDates = Array.from(byDate.keys()).sort((a, b) => (a < b ? 1 : -1))
  const latestDate = sortedDates[0] ?? null
  const prevDate = sortedDates[1] ?? null

  const pct = (p: number, t: number) => (t === 0 ? 0 : Math.round((p * 1000) / t) / 10)
  const latestEntry = latestDate ? byDate.get(latestDate) : null
  const prevEntry = prevDate ? byDate.get(prevDate) : null

  // Fees summary
  let feesCollected = 0
  let feesPending = 0
  let overdueFeesCount = 0
  const alerts: CriticalAlert[] = []

  for (const f of fees) {
    const amt = Number(f.amount)
    if (f.status === 'paid') {
      feesCollected += amt
    } else {
      feesPending += amt
      if (f.due_date && f.due_date < today) {
        overdueFeesCount += 1
        alerts.push({
          id: `fee-${f.id}`,
          category: 'fees',
          title: `${studentNameMap.get(f.student_id) ?? 'Student'} — overdue fee`,
          detail: `${f.fee_type} (due ${f.due_date})`,
          badge: `₹${amt.toLocaleString('en-IN')}`,
        })
      }
    }
  }

  const feesTotal = feesCollected + feesPending

  // Attendance alerts (<75%)
  const attAlerts: { percent: number; alert: CriticalAlert }[] = []
  for (const p of Array.from(pairAtt.values())) {
    const raw = p.total === 0 ? 0 : (p.present * 100) / p.total
    if (raw < ATTENDANCE_THRESHOLD) {
      const rounded = Math.round(raw * 10) / 10
      attAlerts.push({
        percent: rounded,
        alert: {
          id: `att-${p.studentId}-${p.subjectId}`,
          category: 'attendance',
          title: `${studentNameMap.get(p.studentId) ?? 'Student'} — ${subjectNameMap.get(p.subjectId) ?? 'Subject'}`,
          detail: `${p.present}/${p.total} sessions attended · Parent alert flagged`,
          badge: `${rounded}%`,
        },
      })
    }
  }
  attAlerts.sort((a, b) => a.percent - b.percent)
  alerts.unshift(...attAlerts.map((a) => a.alert))

  // Academic Heatmap (latest exam % per student × subject)
  const latestResultMap = new Map<string, number>()
  for (const r of results) {
    const key = `${r.student_id}:${r.subject_id}`
    if (latestResultMap.has(key)) continue
    const max = Number(r.max_marks)
    latestResultMap.set(key, max <= 0 ? 0 : Math.round((Number(r.marks_obtained) * 1000) / max) / 10)
  }

  const heatmapRows: HeatmapStudentRow[] = students.map((st) => {
    const scores: Record<string, number | null> = {}
    for (const sub of subjects) {
      scores[sub.id] = latestResultMap.get(`${st.id}:${sub.id}`) ?? null
    }
    return {
      studentId: st.id,
      studentName: st.name,
      scores,
    }
  })

  // Compliance / Records completeness
  const studentsWithGuardians = new Set(guardians.map((g) => g.student_id)).size
  const studentsWithAttendance = new Set(attendance.map((a) => a.student_id)).size
  const guardianRatio = students.length === 0 ? 1 : studentsWithGuardians / students.length
  const attRatio = students.length === 0 ? 1 : studentsWithAttendance / students.length
  const compliancePercent = Math.round(((guardianRatio + attRatio) / 2) * 100)

  return {
    totalStudents: students.length,
    totalTeachers: teachers.length,
    totalSubjects: subjects.length,
    overallAttendance: pct(totalPresent, attendance.length),
    latestDayAttendance: latestEntry ? pct(latestEntry.present, latestEntry.total) : null,
    previousDayAttendance: prevEntry ? pct(prevEntry.present, prevEntry.total) : null,
    latestDayLabel: latestDate,
    feesCollected,
    feesPending,
    feesTotal,
    feesCollectedPercent: feesTotal === 0 ? 0 : Math.round((feesCollected * 100) / feesTotal),
    overdueFeesCount,
    alerts,
    heatmapSubjects: subjects,
    heatmapRows,
    compliancePercent,
    guardianCoverageCount: studentsWithGuardians,
    internshipsCount: internships.length,
  }
}

export type HodStudentRecord = {
  id: string
  name: string
  kosmoId: string | null
  classLevel: number
  phone: string | null
  guardianName: string | null
  guardianRelation: string | null
  guardianPhone: string | null
  attendancePercent: number
  avgScorePercent: number | null
  feesPending: number
  hasOverdueFee: boolean
  internshipsCount: number
}

export async function getHodStudentsDirectory(): Promise<HodStudentRecord[]> {
  const supabase = await createClient()
  const today = new Date().toISOString().slice(0, 10)

  const [studentsRes, profilesRes, guardiansRes, attendanceRes, resultsRes, feesRes, internshipsRes] =
    await Promise.all([
      supabase
        .from('students')
        .select('id, profile_id, name, class_level, phone')
        .order('name', { ascending: true }),
      supabase.from('profiles').select('id, kosmo_id'),
      supabase.from('guardians').select('student_id, name, relation, phone'),
      supabase.from('attendance').select('student_id, status'),
      supabase
        .from('results')
        .select('student_id, subject_id, marks_obtained, max_marks, created_at')
        .order('created_at', { ascending: false }),
      supabase.from('fees').select('student_id, amount, due_date, status'),
      supabase.from('internships').select('student_id'),
    ])

  const kosmoByProfile = new Map(
    (profilesRes.data ?? []).map((p) => [p.id as string, p.kosmo_id as string | null])
  )
  const guardianByStudent = new Map<string, { name: string; relation: string; phone: string | null }>()
  for (const g of guardiansRes.data ?? []) {
    if (!guardianByStudent.has(g.student_id)) {
      guardianByStudent.set(g.student_id, {
        name: g.name,
        relation: g.relation,
        phone: g.phone ?? null,
      })
    }
  }

  const attMap = new Map<string, { present: number; total: number }>()
  for (const a of attendanceRes.data ?? []) {
    const entry = attMap.get(a.student_id) ?? { present: 0, total: 0 }
    entry.total += 1
    if (a.status === 'present') entry.present += 1
    attMap.set(a.student_id, entry)
  }

  const seenSubj = new Set<string>()
  const scoreMap = new Map<string, { sum: number; count: number }>()
  for (const r of resultsRes.data ?? []) {
    const key = `${r.student_id}:${r.subject_id}`
    if (seenSubj.has(key)) continue
    seenSubj.add(key)
    const max = Number(r.max_marks)
    if (max <= 0) continue
    const entry = scoreMap.get(r.student_id) ?? { sum: 0, count: 0 }
    entry.sum += (Number(r.marks_obtained) * 100) / max
    entry.count += 1
    scoreMap.set(r.student_id, entry)
  }

  const feeMap = new Map<string, { pending: number; overdue: boolean }>()
  for (const f of feesRes.data ?? []) {
    if (f.status !== 'pending') continue
    const entry = feeMap.get(f.student_id) ?? { pending: 0, overdue: false }
    entry.pending += Number(f.amount)
    if (f.due_date && f.due_date < today) entry.overdue = true
    feeMap.set(f.student_id, entry)
  }

  const internMap = new Map<string, number>()
  for (const i of internshipsRes.data ?? []) {
    internMap.set(i.student_id, (internMap.get(i.student_id) ?? 0) + 1)
  }

  return (studentsRes.data ?? []).map((st) => {
    const att = attMap.get(st.id) ?? { present: 0, total: 0 }
    const sc = scoreMap.get(st.id)
    const fee = feeMap.get(st.id) ?? { pending: 0, overdue: false }
    const guardian = guardianByStudent.get(st.id)

    return {
      id: st.id,
      name: st.name,
      kosmoId: st.profile_id ? (kosmoByProfile.get(st.profile_id) ?? null) : null,
      classLevel: st.class_level,
      phone: st.phone ?? null,
      guardianName: guardian?.name ?? null,
      guardianRelation: guardian?.relation ?? null,
      guardianPhone: guardian?.phone ?? null,
      attendancePercent: att.total === 0 ? 0 : Math.round((att.present * 1000) / att.total) / 10,
      avgScorePercent: sc && sc.count > 0 ? Math.round((sc.sum / sc.count) * 10) / 10 : null,
      feesPending: fee.pending,
      hasOverdueFee: fee.overdue,
      internshipsCount: internMap.get(st.id) ?? 0,
    }
  })
}

export type HodTeacherRecord = {
  id: string
  name: string
  qualification: string | null
  specialization: string | null
  subjects: { id: string; name: string; classLevel: number }[]
  workloadPercent: number
  pendingReviews: number
}

export async function getHodTeachersDirectory(): Promise<HodTeacherRecord[]> {
  const supabase = await createClient()

  const [teachersRes, subjectsRes, assignmentsRes] = await Promise.all([
    supabase
      .from('teachers')
      .select('id, name, qualification, specialization')
      .order('name', { ascending: true }),
    supabase.from('subjects').select('id, name, teacher_id, class_level'),
    supabase
      .from('assignments')
      .select('subject_id, assignment_submissions(status)'),
  ])

  type RawAssignment = {
    subject_id: string
    assignment_submissions: { status: string }[] | null
  }

  const pendingBySubject = new Map<string, number>()
  for (const a of (assignmentsRes.data ?? []) as unknown as RawAssignment[]) {
    const count = (a.assignment_submissions ?? []).filter(
      (s) => s.status === 'submitted' || s.status === 'late'
    ).length
    pendingBySubject.set(a.subject_id, (pendingBySubject.get(a.subject_id) ?? 0) + count)
  }

  const subjects = subjectsRes.data ?? []

  return (teachersRes.data ?? []).map((t) => {
    const assigned = subjects
      .filter((s) => s.teacher_id === t.id)
      .map((s) => ({ id: s.id, name: s.name, classLevel: s.class_level }))
    const pendingReviews = assigned.reduce(
      (sum, s) => sum + (pendingBySubject.get(s.id) ?? 0),
      0
    )

    return {
      id: t.id,
      name: t.name,
      qualification: t.qualification ?? null,
      specialization: t.specialization ?? null,
      subjects: assigned,
      workloadPercent: Math.min(100, Math.round((assigned.length / MAX_SUBJECT_CAPACITY) * 100)),
      pendingReviews,
    }
  })
}
