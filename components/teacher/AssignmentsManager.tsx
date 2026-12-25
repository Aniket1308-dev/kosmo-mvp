'use client'

import { useState, useTransition } from 'react'
import { Plus, ChevronDown, ChevronUp } from 'lucide-react'
import { createAssignmentAction, gradeSubmissionAction } from '@/app/teacher/actions'
import type { TeacherAssignmentItem } from '@/lib/queries/teacher'

type Props = {
  subjects: { id: string; name: string; classLevel: number }[]
  assignments: TeacherAssignmentItem[]
}

function formatDate(iso: string | null) {
  if (!iso) return 'No due date'
  return new Date(`${iso}T00:00:00`).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

const STATUS_STYLE: Record<string, string> = {
  graded: 'bg-kosmo-green/10 text-kosmo-green-dark',
  submitted: 'bg-blue-50 text-blue-700',
  late: 'bg-amber-50 text-amber-700',
  pending: 'bg-gray-100 text-gray-600',
}

export default function AssignmentsManager({ subjects, assignments }: Props) {
  const [showForm, setShowForm] = useState(false)
  const [subjectId, setSubjectId] = useState(subjects[0]?.id ?? '')
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [dueDate, setDueDate] = useState('')
  const [expandedId, setExpandedId] = useState<string | null>(assignments[0]?.id ?? null)
  const [gradeDrafts, setGradeDrafts] = useState<Record<string, string>>({})
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null)
  const [isPending, startTransition] = useTransition()

  function handleCreate(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setFeedback(null)
    startTransition(async () => {
      const res = await createAssignmentAction(subjectId, title, description, dueDate)
      if (res.ok) {
        setFeedback({ type: 'ok', text: res.message })
        setTitle('')
        setDescription('')
        setDueDate('')
        setShowForm(false)
      } else {
        setFeedback({ type: 'err', text: res.error })
      }
    })
  }

  function handleGrade(submissionId: string, fallback: number | null) {
    const raw = gradeDrafts[submissionId] ?? (fallback !== null ? String(fallback) : '')
    const numeric = Number(raw)
    setFeedback(null)
    startTransition(async () => {
      const res = await gradeSubmissionAction(submissionId, numeric)
      if (res.ok) {
        setFeedback({ type: 'ok', text: res.message })
      } else {
        setFeedback({ type: 'err', text: res.error })
      }
    })
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-gray-600">
          {assignments.length} assignment{assignments.length === 1 ? '' : 's'} across{' '}
          {subjects.length} subject{subjects.length === 1 ? '' : 's'}.
        </p>
        {subjects.length > 0 && (
          <button
            type="button"
            onClick={() => setShowForm((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-kosmo-green px-3.5 py-2 text-sm font-semibold text-kosmo-navy transition-colors hover:bg-kosmo-green-dark hover:text-white"
          >
            <Plus size={16} />
            {showForm ? 'Cancel' : 'New assignment'}
          </button>
        )}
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

      {showForm && (
        <form
          onSubmit={handleCreate}
          className="space-y-4 rounded-xl border border-gray-200 bg-white p-5 shadow-sm"
        >
          <h2 className="text-base font-semibold text-kosmo-navy">Create assignment</h2>
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-1">
              <label className="text-xs font-medium uppercase text-gray-500">Subject</label>
              <select
                value={subjectId}
                onChange={(e) => setSubjectId(e.target.value)}
                required
                className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-kosmo-navy focus:border-kosmo-green focus:outline-none focus:ring-2 focus:ring-kosmo-green/30"
              >
                {subjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} (Grade {s.classLevel})
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-medium uppercase text-gray-500">Title</label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Fractions Practice Sheet"
                className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-kosmo-navy focus:border-kosmo-green focus:outline-none focus:ring-2 focus:ring-kosmo-green/30"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-medium uppercase text-gray-500">Due date</label>
              <input
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-kosmo-navy focus:border-kosmo-green focus:outline-none focus:ring-2 focus:ring-kosmo-green/30"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-medium uppercase text-gray-500">
              Description (optional)
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Instructions for students..."
              className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-kosmo-navy focus:border-kosmo-green focus:outline-none focus:ring-2 focus:ring-kosmo-green/30"
            />
          </div>

          <button
            type="submit"
            disabled={isPending}
            className="rounded-lg bg-kosmo-navy px-4 py-2 text-sm font-semibold text-white hover:bg-kosmo-navy-light disabled:opacity-50"
          >
            {isPending ? 'Creating...' : 'Create assignment'}
          </button>
        </form>
      )}

      {assignments.length === 0 ? (
        <div className="rounded-xl border border-gray-200 bg-white p-6 text-sm text-gray-500 shadow-sm">
          No assignments created yet.
        </div>
      ) : (
        <div className="space-y-3">
          {assignments.map((a) => {
            const open = expandedId === a.id
            const gradedCount = a.submissions.filter((s) => s.status === 'graded').length
            const awaitingCount = a.submissions.filter(
              (s) => s.status === 'submitted' || s.status === 'late'
            ).length

            return (
              <div
                key={a.id}
                className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm"
              >
                <button
                  type="button"
                  onClick={() => setExpandedId(open ? null : a.id)}
                  className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left hover:bg-gray-50/70"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-semibold text-kosmo-navy">{a.title}</span>
                      <span className="rounded-full bg-kosmo-mist px-2 py-0.5 text-xs font-medium text-kosmo-navy">
                        {a.subjectName}
                      </span>
                      {awaitingCount > 0 && (
                        <span className="rounded-full bg-blue-50 px-2 py-0.5 text-xs font-medium text-blue-700">
                          {awaitingCount} to review
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 text-xs text-gray-500">
                      Due {formatDate(a.dueDate)} · {gradedCount}/{a.submissions.length} graded
                    </p>
                  </div>
                  {open ? (
                    <ChevronUp size={18} className="shrink-0 text-gray-400" />
                  ) : (
                    <ChevronDown size={18} className="shrink-0 text-gray-400" />
                  )}
                </button>

                {open && (
                  <div className="border-t border-gray-200">
                    {a.description && (
                      <p className="border-b border-gray-100 bg-kosmo-mist/40 px-5 py-3 text-xs text-gray-600">
                        {a.description}
                      </p>
                    )}
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-sm">
                        <thead>
                          <tr className="border-b border-gray-100 text-xs uppercase text-gray-500">
                            <th className="px-5 py-2.5 font-medium">Student</th>
                            <th className="px-5 py-2.5 font-medium">Status</th>
                            <th className="px-5 py-2.5 font-medium">Marks</th>
                            <th className="px-5 py-2.5 text-right font-medium">Action</th>
                          </tr>
                        </thead>
                        <tbody>
                          {a.submissions.map((sub) => (
                            <tr
                              key={sub.id}
                              className="border-b border-gray-100 last:border-0"
                            >
                              <td className="px-5 py-3 font-medium text-kosmo-navy">
                                {sub.studentName}
                              </td>
                              <td className="px-5 py-3">
                                <span
                                  className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ${
                                    STATUS_STYLE[sub.status] ?? 'bg-gray-100 text-gray-600'
                                  }`}
                                >
                                  {sub.status}
                                </span>
                              </td>
                              <td className="px-5 py-3">
                                <input
                                  type="number"
                                  min={0}
                                  max={100}
                                  value={
                                    gradeDrafts[sub.id] ??
                                    (sub.marks !== null ? String(sub.marks) : '')
                                  }
                                  onChange={(e) =>
                                    setGradeDrafts((prev) => ({
                                      ...prev,
                                      [sub.id]: e.target.value,
                                    }))
                                  }
                                  placeholder="—"
                                  className="w-20 rounded border border-gray-300 px-2 py-1 text-xs text-kosmo-navy focus:border-kosmo-green focus:outline-none"
                                />
                              </td>
                              <td className="px-5 py-3 text-right">
                                <button
                                  type="button"
                                  disabled={isPending}
                                  onClick={() => handleGrade(sub.id, sub.marks)}
                                  className="rounded-lg bg-kosmo-green/15 px-3 py-1 text-xs font-semibold text-kosmo-green-dark hover:bg-kosmo-green hover:text-kosmo-navy disabled:opacity-50"
                                >
                                  Save grade
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
