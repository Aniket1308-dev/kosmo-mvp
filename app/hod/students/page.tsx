import { ATTENDANCE_THRESHOLD, getHodStudentsDirectory } from '@/lib/queries/hod'

export default async function HodStudentsPage() {
  const students = await getHodStudentsDirectory()

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-kosmo-green-dark">
          Principal Command Centre
        </p>
        <h1 className="text-xl font-semibold text-kosmo-navy">
          Students Directory ({students.length})
        </h1>
      </div>

      <div className="rounded-xl border border-gray-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-gray-200 text-xs uppercase text-gray-500">
                <th className="px-5 py-3 font-medium">Student</th>
                <th className="px-5 py-3 font-medium">KOSMO ID</th>
                <th className="px-5 py-3 font-medium">Attendance</th>
                <th className="px-5 py-3 font-medium">Avg score</th>
                <th className="px-5 py-3 font-medium">Fees pending</th>
                <th className="px-5 py-3 font-medium">Guardian contact</th>
                <th className="px-5 py-3 font-medium">Activities</th>
              </tr>
            </thead>
            <tbody>
              {students.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-5 py-6 text-center text-gray-500">
                    No students enrolled yet.
                  </td>
                </tr>
              ) : (
                students.map((st) => {
                  const lowAtt = st.attendancePercent < ATTENDANCE_THRESHOLD
                  return (
                    <tr key={st.id} className="border-b border-gray-100 last:border-0">
                      <td className="px-5 py-3">
                        <p className="font-medium text-kosmo-navy">{st.name}</p>
                        <p className="text-xs text-gray-500">Grade {st.classLevel}</p>
                      </td>
                      <td className="px-5 py-3 text-xs font-medium text-gray-600">
                        {st.kosmoId ?? '—'}
                      </td>
                      <td className="px-5 py-3">
                        <span
                          className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium ${
                            lowAtt
                              ? 'bg-red-50 text-red-600'
                              : 'bg-kosmo-green/10 text-kosmo-green-dark'
                          }`}
                        >
                          {st.attendancePercent}%
                        </span>
                      </td>
                      <td className="px-5 py-3">
                        {st.avgScorePercent !== null ? `${st.avgScorePercent}%` : '—'}
                      </td>
                      <td className="px-5 py-3">
                        {st.feesPending === 0 ? (
                          <span className="text-xs font-medium text-kosmo-green-dark">Paid</span>
                        ) : (
                          <div>
                            <p className="font-medium text-kosmo-navy">
                              ₹{st.feesPending.toLocaleString('en-IN')}
                            </p>
                            {st.hasOverdueFee && (
                              <span className="text-xs font-medium text-red-600">Overdue</span>
                            )}
                          </div>
                        )}
                      </td>
                      <td className="px-5 py-3">
                        {st.guardianName ? (
                          <div>
                            <p className="text-sm text-kosmo-navy">{st.guardianName}</p>
                            <p className="text-xs capitalize text-gray-500">
                              {st.guardianRelation}
                              {st.guardianPhone ? ` · ${st.guardianPhone}` : ''}
                            </p>
                          </div>
                        ) : (
                          <span className="text-xs text-gray-400">Not linked</span>
                        )}
                      </td>
                      <td className="px-5 py-3 text-gray-600">{st.internshipsCount}</td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
