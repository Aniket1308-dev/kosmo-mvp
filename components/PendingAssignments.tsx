import type { PendingAssignment } from '@/lib/queries/student'

function formatDate(iso: string) {
  return new Date(`${iso}T00:00:00`).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
  })
}

export default function PendingAssignments({ items }: { items: PendingAssignment[] }) {
  const today = new Date().toISOString().slice(0, 10) // YYYY-MM-DD

  // Earliest due date first; no due date goes last
  const sorted = [...items].sort((a, b) => {
    if (a.dueDate === b.dueDate) return 0
    if (a.dueDate === null) return 1
    if (b.dueDate === null) return -1
    return a.dueDate < b.dueDate ? -1 : 1
  })

  return (
    <div className="rounded-xl border border-gray-200 bg-white shadow-sm">
      <h2 className="px-5 pt-5 text-base font-semibold text-kosmo-navy">Pending assignments</h2>

      {sorted.length === 0 ? (
        <p className="px-5 pb-5 pt-3 text-sm text-gray-500">Nothing pending. All caught up.</p>
      ) : (
        <ul className="mt-3">
          {sorted.map((item) => {
            const urgent = item.dueDate !== null && item.dueDate <= today
            return (
              <li
                key={item.id}
                className="flex items-center justify-between gap-4 border-t border-gray-100 px-5 py-3 text-sm"
              >
                <span className="min-w-0 font-medium text-kosmo-navy">{item.title}</span>
                <span
                  className={`shrink-0 text-xs ${
                    urgent ? 'font-medium text-red-600' : 'text-gray-500'
                  }`}
                >
                  {item.dueDate ? `Due ${formatDate(item.dueDate)}` : 'No due date'}
                </span>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}