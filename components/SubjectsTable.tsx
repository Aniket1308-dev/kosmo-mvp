import type { SubjectAttendance, LatestResult } from '@/lib/queries/student'

type Props = {
  attendance: SubjectAttendance[]
  results: LatestResult[]
}

export default function SubjectsTable({ attendance, results }: Props) {
  const resultBySubject = new Map(results.map((r) => [r.subjectId, r]))

  return (
    <div className="rounded-xl border border-gray-200 bg-white shadow-sm">
      <h2 className="px-5 pt-5 text-base font-semibold text-kosmo-navy">Subjects</h2>

      <div className="overflow-x-auto">
        <table className="mt-3 w-full text-left text-sm">
          <thead>
            <tr className="border-b border-gray-200 text-xs uppercase text-gray-500">
              <th className="px-5 py-3 font-medium">Subject</th>
              <th className="px-5 py-3 font-medium">Attendance</th>
              <th className="px-5 py-3 font-medium">Status</th>
              <th className="px-5 py-3 font-medium">Latest result</th>
            </tr>
          </thead>
          <tbody>
            {attendance.map((a) => {
              const result = resultBySubject.get(a.subjectId)
              return (
                <tr key={a.subjectId} className="border-b border-gray-100 last:border-0">
                  <td className="px-5 py-3 font-medium text-kosmo-navy">{a.subjectName}</td>
                  <td className="px-5 py-3">{a.percent}%</td>
                  <td className="px-5 py-3">
                    <span
                      className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium ${
                        a.isDanger
                          ? 'bg-red-50 text-red-600'
                          : 'bg-kosmo-green/10 text-kosmo-green-dark'
                      }`}
                    >
                      {a.isDanger ? 'Below 75%' : 'On track'}
                    </span>
                  </td>
                  <td className="px-5 py-3">
                    {result ? (
                      <>
                        {result.percent}%
                        <span className="ml-2 text-xs text-gray-500">{result.examName}</span>
                      </>
                    ) : (
                      '—'
                    )}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}