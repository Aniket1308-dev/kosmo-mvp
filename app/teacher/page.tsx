import Link from 'next/link'
import { BookOpen, Users, ClipboardCheck, AlertTriangle, ArrowRight } from 'lucide-react'
import StatCard from '@/components/StatCard'
import {
  ATTENDANCE_THRESHOLD,
  MAX_SUBJECT_CAPACITY,
  getTeacherOverview,
} from '@/lib/queries/teacher'

export default async function TeacherPage() {
  const data = await getTeacherOverview()

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-kosmo-green-dark">
            Teacher Resource Hub
          </p>
          <h1 className="text-xl font-semibold text-kosmo-navy">
            Welcome back, {data.teacherName}
          </h1>
          {(data.qualification || data.specialization) && (
            <p className="text-xs text-gray-500">
              {[data.specialization, data.qualification].filter(Boolean).join(' · ')}
            </p>
          )}
        </div>

        <div className="flex gap-2">
          <Link
            href="/teacher/attendance"
            className="rounded-lg bg-kosmo-green px-3.5 py-2 text-sm font-semibold text-kosmo-navy transition-colors hover:bg-kosmo-green-dark hover:text-white"
          >
            Take attendance
          </Link>
          <Link
            href="/teacher/assignments"
            className="rounded-lg border border-gray-300 bg-white px-3.5 py-2 text-sm font-medium text-kosmo-navy hover:bg-gray-50"
          >
            Assignments
          </Link>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          icon={<BookOpen size={24} />}
          label="Assigned subjects"
          value={String(data.subjects.length)}
          status={`Capacity: ${data.subjects.length} of ${MAX_SUBJECT_CAPACITY} subjects`}
        />
        <StatCard
          icon={<Users size={24} />}
          label="Students taught"
          value={String(data.totalStudents)}
          status={
            data.overallAttendance > 0
              ? `${data.overallAttendance}% avg attendance`
              : 'No attendance logged yet'
          }
          tone={data.overallAttendance > 0 && data.overallAttendance < ATTENDANCE_THRESHOLD ? 'danger' : 'ok'}
        />
        <StatCard
          icon={<ClipboardCheck size={24} />}
          label="Pending reviews"
          value={String(data.pendingReviews)}
          status={
            data.pendingReviews === 0
              ? 'All submissions graded'
              : 'Submitted work awaiting marks'
          }
        />
        <StatCard
          icon={<AlertTriangle size={24} />}
          label="Below 75% alerts"
          value={String(data.alerts.length)}
          status={
            data.alerts.length === 0
              ? 'All students on track'
              : 'Early intervention recommended'
          }
          tone={data.alerts.length > 0 ? 'danger' : 'ok'}
        />
      </div>

      {/* Workload & Teaching Week Card (Slide 7) */}
      <section className="rounded-xl bg-kosmo-navy p-6 text-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold">My teaching load</h2>
            <p className="text-xs text-gray-300">
              Assigned classes and workload against term capacity.
            </p>
          </div>
          <span className="rounded-full bg-kosmo-navy-light px-3 py-1 text-xs font-medium text-kosmo-green">
            {data.workloadPercent}% of capacity
          </span>
        </div>

        <div className="mt-4 h-2.5 overflow-hidden rounded-full bg-kosmo-navy-light">
          <div
            className={`h-full rounded-full ${
              data.workloadPercent > 90 ? 'bg-amber-400' : 'bg-kosmo-green'
            }`}
            style={{ width: `${data.workloadPercent}%` }}
          />
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          {data.subjects.length === 0 ? (
            <span className="text-sm text-gray-300">No subjects assigned yet.</span>
          ) : (
            data.subjects.map((s) => (
              <span
                key={s.id}
                className="rounded-full bg-kosmo-navy-light px-3.5 py-1.5 text-xs font-medium text-white"
              >
                Grade {s.classLevel} · {s.name}
              </span>
            ))
          )}
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Assigned Subjects Table */}
        <section className="rounded-xl border border-gray-200 bg-white shadow-sm lg:col-span-2">
          <div className="flex items-center justify-between px-5 pt-5">
            <h2 className="text-base font-semibold text-kosmo-navy">Subject overview</h2>
            <Link
              href="/teacher/assignments"
              className="inline-flex items-center gap-1 text-xs font-medium text-kosmo-green-dark hover:underline"
            >
              Manage work <ArrowRight size={12} />
            </Link>
          </div>

          {data.subjects.length === 0 ? (
            <p className="px-5 pb-5 pt-3 text-sm text-gray-500">
              No subjects are linked to your teacher profile yet.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="mt-3 w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-gray-200 text-xs uppercase text-gray-500">
                    <th className="px-5 py-3 font-medium">Subject</th>
                    <th className="px-5 py-3 font-medium">Attendance</th>
                    <th className="px-5 py-3 font-medium">Avg score</th>
                    <th className="px-5 py-3 font-medium">To grade</th>
                    <th className="px-5 py-3 font-medium">At risk</th>
                  </tr>
                </thead>
                <tbody>
                  {data.subjects.map((s) => (
                    <tr key={s.id} className="border-b border-gray-100 last:border-0">
                      <td className="px-5 py-3 font-medium text-kosmo-navy">
                        {s.name}
                        <span className="ml-2 text-xs font-normal text-gray-500">
                          Gr {s.classLevel}
                        </span>
                      </td>
                      <td className="px-5 py-3">{s.attendancePercent}%</td>
                      <td className="px-5 py-3">
                        {s.avgResultPercent !== null ? `${s.avgResultPercent}%` : '—'}
                      </td>
                      <td className="px-5 py-3">{s.pendingReviewCount}</td>
                      <td className="px-5 py-3">
                        <span
                          className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium ${
                            s.belowThresholdCount > 0
                              ? 'bg-red-50 text-red-600'
                              : 'bg-kosmo-green/10 text-kosmo-green-dark'
                          }`}
                        >
                          {s.belowThresholdCount > 0
                            ? `${s.belowThresholdCount} below 75%`
                            : 'On track'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Attendance Watchlist */}
        <section className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
          <h2 className="text-base font-semibold text-kosmo-navy">Attendance watchlist</h2>
          <p className="mt-0.5 text-xs text-gray-500">
            Students falling below {ATTENDANCE_THRESHOLD}% in your classes.
          </p>

          {data.alerts.length === 0 ? (
            <p className="mt-4 text-sm text-gray-500">Everyone is above 75%. Quiet day.</p>
          ) : (
            <ul className="mt-4 space-y-2.5">
              {data.alerts.map((alert) => (
                <li
                  key={`${alert.subjectId}-${alert.studentId}`}
                  className="flex items-center justify-between gap-3 rounded-lg border border-red-100 bg-red-50/60 px-3.5 py-2.5"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-kosmo-navy">
                      {alert.studentName}
                    </p>
                    <p className="text-xs text-gray-600">
                      {alert.subjectName} · {alert.present}/{alert.total} days
                    </p>
                  </div>
                  <span className="shrink-0 rounded-full bg-red-100 px-2.5 py-0.5 text-xs font-semibold text-red-700">
                    {alert.percent}%
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  )
}
