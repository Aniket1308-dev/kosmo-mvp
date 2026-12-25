import { getHodTeachersDirectory } from '@/lib/queries/hod'

export default async function HodTeachersPage() {
  const teachers = await getHodTeachersDirectory()

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-kosmo-green-dark">
          Principal Command Centre
        </p>
        <h1 className="text-xl font-semibold text-kosmo-navy">
          Faculty & Workload ({teachers.length})
        </h1>
      </div>

      {teachers.length === 0 ? (
        <div className="rounded-xl border border-gray-200 bg-white p-6 text-sm text-gray-500 shadow-sm">
          No teachers found.
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {teachers.map((t) => (
            <section
              key={t.id}
              className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-base font-semibold text-kosmo-navy">{t.name}</h2>
                  <p className="text-xs text-gray-500">
                    {[t.specialization, t.qualification].filter(Boolean).join(' · ') || 'Faculty'}
                  </p>
                </div>
                <span className="shrink-0 rounded-full bg-kosmo-mist px-2.5 py-0.5 text-xs font-medium text-kosmo-navy">
                  {t.workloadPercent}% load
                </span>
              </div>

              <div className="mt-4">
                <div className="flex justify-between text-xs text-gray-500">
                  <span>Workload against capacity</span>
                  <span>{t.subjects.length} subject{t.subjects.length === 1 ? '' : 's'}</span>
                </div>
                <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-gray-100">
                  <div
                    className={`h-full rounded-full ${
                      t.workloadPercent > 90 ? 'bg-amber-500' : 'bg-kosmo-green'
                    }`}
                    style={{ width: `${t.workloadPercent}%` }}
                  />
                </div>
              </div>

              <div className="mt-4 flex flex-wrap gap-2">
                {t.subjects.length === 0 ? (
                  <span className="text-xs text-gray-400">No subjects assigned</span>
                ) : (
                  t.subjects.map((s) => (
                    <span
                      key={s.id}
                      className="rounded-full bg-kosmo-green/10 px-3 py-1 text-xs font-medium text-kosmo-green-dark"
                    >
                      Grade {s.classLevel} · {s.name}
                    </span>
                  ))
                )}
              </div>

              <p className="mt-4 border-t border-gray-100 pt-3 text-xs text-gray-500">
                {t.pendingReviews === 0
                  ? 'No pending assignment reviews'
                  : `${t.pendingReviews} submission${t.pendingReviews === 1 ? '' : 's'} awaiting grade`}
              </p>
            </section>
          ))}
        </div>
      )}
    </div>
  )
}
