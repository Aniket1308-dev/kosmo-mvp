'use client'

import { useMemo, useState, useTransition } from 'react'
import { Check, X, Save } from 'lucide-react'
import { saveAttendanceAction } from '@/app/teacher/actions'
import type { AttendanceFormData } from '@/lib/queries/teacher'

function todayIso() {
  return new Date().toISOString().slice(0, 10)
}

export default function AttendanceMarker({ data }: { data: AttendanceFormData }) {
  const [subjectId, setSubjectId] = useState(data.subjects[0]?.id ?? '')
  const [date, setDate] = useState(todayIso)
  const [isPending, startTransition] = useTransition()
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null)

  const activeSubject = data.subjects.find((s) => s.id === subjectId)
  const classStudents = useMemo(
    () =>
      activeSubject
        ? data.students.filter((st) => st.classLevel === activeSubject.classLevel)
        : [],
    [activeSubject, data.students]
  )

  const buildInitialMarks = (subId: string, d: string) => {
    const sub = data.subjects.find((s) => s.id === subId)
    const saved = data.existing[subId]?.[d] ?? {}
    const map: Record<string, 'present' | 'absent'> = {}
    if (!sub) return map
    for (const st of data.students) {
      if (st.classLevel === sub.classLevel) {
        map[st.id] = saved[st.id] ?? 'present'
      }
    }
    return map
  }

  const [marks, setMarks] = useState<Record<string, 'present' | 'absent'>>(() =>
    buildInitialMarks(data.subjects[0]?.id ?? '', todayIso())
  )

  const hasSavedRecord = Boolean(data.existing[subjectId]?.[date])

  function handleSubjectChange(nextId: string) {
    setSubjectId(nextId)
    setMarks(buildInitialMarks(nextId, date))
    setFeedback(null)
  }

  function handleDateChange(nextDate: string) {
    setDate(nextDate)
    setMarks(buildInitialMarks(subjectId, nextDate))
    setFeedback(null)
  }

  function setStatus(studentId: string, status: 'present' | 'absent') {
    setMarks((prev) => ({ ...prev, [studentId]: status }))
    setFeedback(null)
  }

  function markAll(status: 'present' | 'absent') {
    const next: Record<string, 'present' | 'absent'> = {}
    for (const st of classStudents) next[st.id] = status
    setMarks(next)
    setFeedback(null)
  }

  function handleSave() {
    if (!subjectId || classStudents.length === 0) return
    const entries = classStudents.map((st) => ({
      studentId: st.id,
      status: marks[st.id] ?? 'present',
    }))

    startTransition(async () => {
      const res = await saveAttendanceAction(subjectId, date, entries)
      if (res.ok) {
        setFeedback({ type: 'ok', text: res.message })
      } else {
        setFeedback({ type: 'err', text: res.error })
      }
    })
  }

  const presentCount = classStudents.filter((st) => (marks[st.id] ?? 'present') === 'present').length
  const absentCount = classStudents.length - presentCount

  if (data.subjects.length === 0) {
    return (
      <div className="rounded-xl border border-gray-200 bg-white p-6 text-sm text-gray-500 shadow-sm">
        No subjects are assigned to your profile yet.
      </div>
    )
  }

  return (
    <div className="space-y-5">
      {/* Controls */}
      <div className="flex flex-wrap items-end justify-between gap-4 rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
        <div className="flex flex-wrap gap-4">
          <div className="space-y-1">
            <label htmlFor="subject" className="text-xs font-medium uppercase text-gray-500">
              Subject
            </label>
            <select
              id="subject"
              value={subjectId}
              onChange={(e) => handleSubjectChange(e.target.value)}
              className="block rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-kosmo-navy focus:border-kosmo-green focus:outline-none focus:ring-2 focus:ring-kosmo-green/30"
            >
              {data.subjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} (Grade {s.classLevel})
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label htmlFor="date" className="text-xs font-medium uppercase text-gray-500">
              Date
            </label>
            <input
              id="date"
              type="date"
              value={date}
              onChange={(e) => handleDateChange(e.target.value)}
              className="block rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-kosmo-navy focus:border-kosmo-green focus:outline-none focus:ring-2 focus:ring-kosmo-green/30"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => markAll('present')}
            className="rounded-lg border border-gray-300 bg-white px-3 py-2 text-xs font-medium text-kosmo-navy hover:bg-gray-50"
          >
            All present
          </button>
          <button
            type="button"
            onClick={() => markAll('absent')}
            className="rounded-lg border border-gray-300 bg-white px-3 py-2 text-xs font-medium text-kosmo-navy hover:bg-gray-50"
          >
            All absent
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={isPending || classStudents.length === 0}
            className="inline-flex items-center gap-1.5 rounded-lg bg-kosmo-green px-4 py-2 text-sm font-semibold text-kosmo-navy transition-colors hover:bg-kosmo-green-dark hover:text-white disabled:opacity-50"
          >
            <Save size={16} />
            {isPending ? 'Saving...' : 'Save attendance'}
          </button>
        </div>
      </div>

      {feedback && (
        <div
          className={`rounded-lg border px-4 py-3 text-sm ${
            feedback.type === 'ok'
              ? 'border-kosmo-green/40 bg-kosmo-green/10 text-kosmo-green-dark'
              : 'border-red-200 bg-red-50 text-red-700'
          }`}
        >
          {feedback.text}
        </div>
      )}

      {/* Roll Call List */}
      <div className="rounded-xl border border-gray-200 bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-200 px-5 py-4">
          <div className="flex items-center gap-2">
            <h2 className="text-base font-semibold text-kosmo-navy">
              {activeSubject?.name} · Grade {activeSubject?.classLevel}
            </h2>
            <span
              className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                hasSavedRecord
                  ? 'bg-kosmo-green/10 text-kosmo-green-dark'
                  : 'bg-gray-100 text-gray-600'
              }`}
            >
              {hasSavedRecord ? 'Recorded' : 'Not yet saved'}
            </span>
          </div>
          <p className="text-xs text-gray-500">
            <span className="font-semibold text-kosmo-green-dark">{presentCount} present</span>
            {' · '}
            <span className="font-semibold text-red-600">{absentCount} absent</span>
          </p>
        </div>

        {classStudents.length === 0 ? (
          <p className="p-5 text-sm text-gray-500">No students enrolled in this grade yet.</p>
        ) : (
          <ul className="divide-y divide-gray-100">
            {classStudents.map((student) => {
              const status = marks[student.id] ?? 'present'
              const isPresent = status === 'present'
              return (
                <li
                  key={student.id}
                  className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5"
                >
                  <span className="text-sm font-medium text-kosmo-navy">{student.name}</span>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setStatus(student.id, 'present')}
                      className={`inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                        isPresent
                          ? 'bg-kosmo-green text-kosmo-navy'
                          : 'border border-gray-200 bg-white text-gray-500 hover:bg-gray-50'
                      }`}
                    >
                      <Check size={14} /> Present
                    </button>
                    <button
                      type="button"
                      onClick={() => setStatus(student.id, 'absent')}
                      className={`inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                        !isPresent
                          ? 'bg-red-600 text-white'
                          : 'border border-gray-200 bg-white text-gray-500 hover:bg-gray-50'
                      }`}
                    >
                      <X size={14} /> Absent
                    </button>
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </div>
    </div>
  )
}
