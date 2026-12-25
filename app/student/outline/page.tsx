import { Award, ShieldCheck, TrendingUp, TrendingDown, Minus, Users, IndianRupee } from 'lucide-react'
import { getStudentOutline } from '@/lib/queries/student'

function formatDate(iso: string | null) {
  if (!iso) return 'Present'
  return new Date(`${iso}T00:00:00`).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

export default async function StudentOutlinePage() {
  const outline = await getStudentOutline()
  const today = new Date().toISOString().slice(0, 10)

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-kosmo-green-dark">
            KOSMO ID · Permanent Record
          </p>
          <h1 className="text-xl font-semibold text-kosmo-navy">Success Outline</h1>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-kosmo-navy px-3 py-1 text-xs font-medium text-white">
          <ShieldCheck size={14} className="text-kosmo-green" />
          {outline.kosmoId}
        </span>
      </div>

      {/* Permanent Student Record Card */}
      <section className="rounded-xl bg-kosmo-navy p-6 text-white shadow-sm">
        <div className="grid gap-6 md:grid-cols-3">
          <div className="space-y-1">
            <p className="text-xs uppercase tracking-wider text-kosmo-green">Student Profile</p>
            <h2 className="text-2xl font-semibold">{outline.fullName}</h2>
            <p className="text-sm text-gray-300">
              {outline.classLevel !== null ? `Grade ${outline.classLevel}` : 'Grade not assigned'}
              {outline.phone ? ` · ${outline.phone}` : ''}
            </p>
            {outline.address && <p className="text-xs text-gray-400">{outline.address}</p>}
          </div>

          <div className="space-y-2 md:col-span-2">
            <div className="flex items-center gap-2 text-xs uppercase tracking-wider text-gray-300">
              <Users size={14} className="text-kosmo-green" />
              Parent / Guardian Sync
            </div>
            {outline.guardians.length === 0 ? (
              <p className="text-sm text-gray-300">No guardian record linked yet.</p>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2">
                {outline.guardians.map((g, idx) => (
                  <div
                    key={`${g.name}-${idx}`}
                    className="rounded-lg bg-kosmo-navy-light px-4 py-3"
                  >
                    <p className="text-sm font-medium text-white">{g.name}</p>
                    <p className="text-xs capitalize text-gray-300">
                      {g.relation}
                      {g.phone ? ` · ${g.phone}` : ''}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Academic Growth Story */}
      <section className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="text-base font-semibold text-kosmo-navy">Academic Growth</h2>
            <p className="text-xs text-gray-500">
              Progress across exams instead of a single static snapshot.
            </p>
          </div>
        </div>

        {outline.subjectGrowth.length === 0 ? (
          <p className="text-sm text-gray-500">No exam results recorded yet.</p>
        ) : (
          <div className="grid gap-4 md:grid-cols-3">
            {outline.subjectGrowth.map((s) => {
              const trendUp = s.delta !== null && s.delta > 0
              const trendDown = s.delta !== null && s.delta < 0
              return (
                <div
                  key={s.subjectId}
                  className="rounded-lg border border-gray-100 bg-kosmo-mist/60 p-4"
                >
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-semibold text-kosmo-navy">{s.subjectName}</h3>
                    {s.delta !== null && (
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium ${
                          trendUp
                            ? 'bg-kosmo-green/10 text-kosmo-green-dark'
                            : trendDown
                              ? 'bg-red-50 text-red-600'
                              : 'bg-gray-200 text-gray-600'
                        }`}
                      >
                        {trendUp ? (
                          <TrendingUp size={12} />
                        ) : trendDown ? (
                          <TrendingDown size={12} />
                        ) : (
                          <Minus size={12} />
                        )}
                        {s.delta > 0 ? `+${s.delta}%` : `${s.delta}%`}
                      </span>
                    )}
                  </div>

                  <div className="mt-3 space-y-2.5">
                    {s.exams.map((exam) => (
                      <div key={exam.examName}>
                        <div className="flex justify-between text-xs">
                          <span className="text-gray-600">{exam.examName}</span>
                          <span className="font-medium text-kosmo-navy">
                            {exam.marksObtained}/{exam.maxMarks} ({exam.percent}%)
                          </span>
                        </div>
                        <div className="mt-1 h-2 overflow-hidden rounded-full bg-gray-200">
                          <div
                            className={`h-full rounded-full ${
                              exam.percent < 55
                                ? 'bg-red-500'
                                : exam.percent < 75
                                  ? 'bg-amber-500'
                                  : 'bg-kosmo-green'
                            }`}
                            style={{ width: `${Math.min(100, Math.max(0, exam.percent))}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Internships & Activities */}
        <section className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
          <div className="mb-3 flex items-center gap-2">
            <Award size={18} className="text-kosmo-green-dark" />
            <h2 className="text-base font-semibold text-kosmo-navy">Internships & Activities</h2>
          </div>

          {outline.internships.length === 0 ? (
            <p className="text-sm text-gray-500">No activities recorded yet.</p>
          ) : (
            <ul className="divide-y divide-gray-100">
              {outline.internships.map((item) => (
                <li key={item.id} className="flex items-start justify-between gap-4 py-3">
                  <div>
                    <p className="text-sm font-medium text-kosmo-navy">{item.title}</p>
                    <p className="text-xs text-gray-500">
                      {item.organization} · {formatDate(item.startDate)} – {formatDate(item.endDate)}
                    </p>
                  </div>
                  <span
                    className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ${
                      item.status === 'completed'
                        ? 'bg-kosmo-green/10 text-kosmo-green-dark'
                        : 'bg-amber-50 text-amber-700'
                    }`}
                  >
                    {item.status}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Fee Ledger */}
        <section className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
          <div className="mb-3 flex items-center gap-2">
            <IndianRupee size={18} className="text-kosmo-green-dark" />
            <h2 className="text-base font-semibold text-kosmo-navy">Fee Ledger</h2>
          </div>

          {outline.fees.length === 0 ? (
            <p className="text-sm text-gray-500">No fee records found.</p>
          ) : (
            <ul className="divide-y divide-gray-100">
              {outline.fees.map((fee) => {
                const isOverdue =
                  fee.status === 'pending' && fee.dueDate !== null && fee.dueDate < today
                return (
                  <li key={fee.id} className="flex items-center justify-between gap-4 py-3">
                    <div>
                      <p className="text-sm font-medium text-kosmo-navy">{fee.feeType}</p>
                      <p className="text-xs text-gray-500">
                        Due {formatDate(fee.dueDate)}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-semibold text-kosmo-navy">
                        ₹{fee.amount.toLocaleString('en-IN')}
                      </p>
                      <span
                        className={`inline-block rounded-full px-2 py-0.5 text-xs font-medium capitalize ${
                          fee.status === 'paid'
                            ? 'bg-kosmo-green/10 text-kosmo-green-dark'
                            : isOverdue
                              ? 'bg-red-50 text-red-600'
                              : 'bg-amber-50 text-amber-700'
                        }`}
                      >
                        {isOverdue ? 'overdue' : fee.status}
                      </span>
                    </div>
                  </li>
                )
              })}
            </ul>
          )}
        </section>
      </div>
    </div>
  )
}
