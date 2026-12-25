import Link from 'next/link'
import { Users, CalendarCheck, IndianRupee, AlertTriangle, ArrowRight, ShieldCheck } from 'lucide-react'
import StatCard from '@/components/StatCard'
import { ATTENDANCE_THRESHOLD, getHodDashboard } from '@/lib/queries/hod'

function heatColor(score: number | null) {
  if (score === null) return 'bg-kosmo-navy-light text-gray-400'
  if (score >= 85) return 'bg-kosmo-green text-kosmo-navy'
  if (score >= 70) return 'bg-kosmo-green/60 text-kosmo-navy'
  if (score >= 55) return 'bg-amber-400/80 text-kosmo-navy'
  return 'bg-red-500/85 text-white'
}

export default async function HodPage() {
  const data = await getHodDashboard()
  const dayDelta =
    data.latestDayAttendance !== null && data.previousDayAttendance !== null
      ? Math.round((data.latestDayAttendance - data.previousDayAttendance) * 10) / 10
      : null

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-kosmo-green-dark">
            Quiet Intelligence · Morning Briefing
          </p>
          <h1 className="text-xl font-semibold text-kosmo-navy">Principal Command Centre</h1>
        </div>
        <div className="flex gap-2">
          <Link
            href="/hod/students"
            className="rounded-lg bg-kosmo-navy px-3.5 py-2 text-sm font-medium text-white hover:bg-kosmo-navy-light"
          >
            Students ({data.totalStudents})
          </Link>
          <Link
            href="/hod/teachers"
            className="rounded-lg border border-gray-300 bg-white px-3.5 py-2 text-sm font-medium text-kosmo-navy hover:bg-gray-50"
          >
            Teachers ({data.totalTeachers})
          </Link>
        </div>
      </div>

      {/* Top KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          icon={<Users size={24} />}
          label="Total strength"
          value={String(data.totalStudents)}
          status={`${data.totalTeachers} teachers · ${data.totalSubjects} subjects`}
        />
        <StatCard
          icon={<CalendarCheck size={24} />}
          label="Attendance rate"
          value={`${data.overallAttendance}%`}
          status={
            dayDelta === null
              ? 'Cumulative across all subjects'
              : `Latest day: ${data.latestDayAttendance}% (${dayDelta >= 0 ? '+' : ''}${dayDelta}% vs prev)`
          }
          tone={data.overallAttendance < ATTENDANCE_THRESHOLD ? 'danger' : 'ok'}
        />
        <StatCard
          icon={<IndianRupee size={24} />}
          label="Fees collected"
          value={`₹${data.feesCollected.toLocaleString('en-IN')}`}
          status={`₹${data.feesPending.toLocaleString('en-IN')} outstanding (${data.feesCollectedPercent}%)`}
          tone={data.overdueFeesCount > 0 ? 'danger' : 'ok'}
        />
        <StatCard
          icon={<AlertTriangle size={24} />}
          label="Critical alerts"
          value={String(data.alerts.length)}
          status={
            data.alerts.length === 0
              ? 'School running smoothly today'
              : `${data.overdueFeesCount} overdue fee${data.overdueFeesCount === 1 ? '' : 's'} · attendance flags`
          }
          tone={data.alerts.length > 0 ? 'danger' : 'ok'}
        />
      </div>

      {/* Principal Command Centre Panel (matches Slide 8) */}
      <section className="rounded-2xl bg-kosmo-navy p-6 text-white shadow-sm">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-semibold">School at a glance</h2>
            <p className="text-xs text-gray-300">
              Live snapshot across attendance, fees, alerts, and academic performance.
            </p>
          </div>
          {data.latestDayLabel && (
            <span className="rounded-full bg-kosmo-navy-light px-3 py-1 text-xs text-gray-300">
              Latest session: {data.latestDayLabel}
            </span>
          )}
        </div>

        {/* 3 Mini Progress Tiles */}
        <div className="grid gap-4 md:grid-cols-3">
          <div className="rounded-xl bg-kosmo-navy-light p-4">
            <p className="text-xs font-medium uppercase tracking-wider text-gray-300">
              Guardian sync coverage
            </p>
            <p className="mt-1 text-lg font-semibold">
              {data.guardianCoverageCount} / {data.totalStudents} students
            </p>
            <div className="mt-3 h-2 overflow-hidden rounded-full bg-kosmo-navy">
              <div
                className="h-full rounded-full bg-kosmo-green"
                style={{
                  width: `${
                    data.totalStudents === 0
                      ? 0
                      : Math.round((data.guardianCoverageCount * 100) / data.totalStudents)
                  }%`,
                }}
              />
            </div>
          </div>

          <div className="rounded-xl bg-kosmo-navy-light p-4">
            <p className="text-xs font-medium uppercase tracking-wider text-gray-300">
              Overall attendance
            </p>
            <p className="mt-1 text-lg font-semibold">{data.overallAttendance}%</p>
            <div className="mt-3 h-2 overflow-hidden rounded-full bg-kosmo-navy">
              <div
                className="h-full rounded-full bg-kosmo-green"
                style={{ width: `${Math.min(100, data.overallAttendance)}%` }}
              />
            </div>
          </div>

          <div className="rounded-xl bg-kosmo-navy-light p-4">
            <p className="text-xs font-medium uppercase tracking-wider text-gray-300">
              Fees collected vs total
            </p>
            <p className="mt-1 text-lg font-semibold">{data.feesCollectedPercent}%</p>
            <div className="mt-3 h-2 overflow-hidden rounded-full bg-kosmo-navy">
              <div
                className="h-full rounded-full bg-kosmo-green"
                style={{ width: `${Math.min(100, data.feesCollectedPercent)}%` }}
              />
            </div>
          </div>
        </div>

        {/* Critical Alerts + Academic Heatmap */}
        <div className="mt-4 grid gap-4 lg:grid-cols-5">
          <div className="rounded-xl bg-kosmo-navy-light p-4 lg:col-span-2">
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium uppercase tracking-wider text-gray-300">
                Critical alerts
              </p>
              <Link
                href="/hod/students"
                className="inline-flex items-center gap-1 text-xs text-kosmo-green hover:underline"
              >
                View all <ArrowRight size={12} />
              </Link>
            </div>

            {data.alerts.length === 0 ? (
              <p className="mt-3 text-sm text-gray-300">No critical alerts right now.</p>
            ) : (
              <ul className="mt-3 space-y-2">
                {data.alerts.slice(0, 6).map((alert) => (
                  <li
                    key={alert.id}
                    className="flex items-center justify-between gap-3 rounded-lg bg-kosmo-navy/70 px-3 py-2"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-white">{alert.title}</p>
                      <p className="truncate text-xs text-gray-400">{alert.detail}</p>
                    </div>
                    <span
                      className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-semibold ${
                        alert.category === 'fees'
                          ? 'bg-amber-400/20 text-amber-300'
                          : 'bg-red-500/20 text-red-300'
                      }`}
                    >
                      {alert.badge}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="rounded-xl bg-kosmo-navy-light p-4 lg:col-span-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-medium uppercase tracking-wider text-gray-300">
                Academic heatmap (latest exam)
              </p>
              <div className="flex items-center gap-2 text-[11px] text-gray-300">
                <span className="inline-flex items-center gap-1">
                  <span className="h-2.5 w-2.5 rounded-sm bg-kosmo-green" /> 85%+
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="h-2.5 w-2.5 rounded-sm bg-kosmo-green/60" /> 70%+
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="h-2.5 w-2.5 rounded-sm bg-amber-400/80" /> 55%+
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="h-2.5 w-2.5 rounded-sm bg-red-500/85" /> &lt;55%
                </span>
              </div>
            </div>

            {data.heatmapRows.length === 0 || data.heatmapSubjects.length === 0 ? (
              <p className="mt-3 text-sm text-gray-300">No exam scores available yet.</p>
            ) : (
              <div className="mt-3 overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="text-gray-300">
                      <th className="py-1.5 pr-3 font-medium">Student</th>
                      {data.heatmapSubjects.map((sub) => (
                        <th key={sub.id} className="px-1.5 py-1.5 text-center font-medium">
                          {sub.name}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {data.heatmapRows.map((row) => (
                      <tr key={row.studentId}>
                        <td className="py-1.5 pr-3 font-medium text-white">{row.studentName}</td>
                        {data.heatmapSubjects.map((sub) => {
                          const score = row.scores[sub.id]
                          return (
                            <td key={sub.id} className="px-1.5 py-1">
                              <div
                                className={`rounded-md py-1.5 text-center font-semibold ${heatColor(
                                  score
                                )}`}
                              >
                                {score !== null ? `${score}%` : '—'}
                              </div>
                            </td>
                          )
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>

        {/* Compliance & Records Bar */}
        <div className="mt-4 rounded-xl bg-kosmo-navy-light p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <ShieldCheck size={16} className="text-kosmo-green" />
              <p className="text-xs font-medium uppercase tracking-wider text-gray-300">
                Records & compliance readiness
              </p>
            </div>
            <span className="text-sm font-semibold text-kosmo-green">
              {data.compliancePercent}% complete
            </span>
          </div>
          <div className="mt-2.5 h-2.5 overflow-hidden rounded-full bg-kosmo-navy">
            <div
              className="h-full rounded-full bg-kosmo-green"
              style={{ width: `${data.compliancePercent}%` }}
            />
          </div>
          <p className="mt-2 text-xs text-gray-300">
            Student guardian contacts, attendance records, and {data.internshipsCount} tracked
            co-curricular activities ready for review.
          </p>
        </div>
      </section>
    </div>
  )
}
