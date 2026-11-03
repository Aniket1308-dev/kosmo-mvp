import type { ReactNode } from 'react'

type StatCardProps = {
  icon: ReactNode
  label: string
  value: string
  status: string
  tone?: 'ok' | 'danger'
}

export default function StatCard({ icon, label, value, status, tone = 'ok' }: StatCardProps) {
  const danger = tone === 'danger'

  return (
    <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
      <div className="flex items-center gap-4">
        <div
          className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-lg ${
            danger ? 'bg-red-50 text-red-600' : 'bg-kosmo-green/10 text-kosmo-green-dark'
          }`}
        >
          {icon}
        </div>
        <div className="min-w-0">
          <p className="text-sm text-gray-500">{label}</p>
          <p className="text-2xl font-semibold text-kosmo-navy">{value}</p>
        </div>
      </div>
      <p className={`mt-3 text-xs ${danger ? 'text-red-600' : 'text-gray-500'}`}>{status}</p>
    </div>
  )
}