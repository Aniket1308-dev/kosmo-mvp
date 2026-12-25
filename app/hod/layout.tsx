import DashboardShell from '@/components/DashboardShell'

export default function HodLayout({ children }: { children: React.ReactNode }) {
  return (
    <DashboardShell
      roleLabel="Principal / HOD"
      links={[
        { href: '/hod', label: 'Command Centre' },
        { href: '/hod/students', label: 'Students' },
        { href: '/hod/teachers', label: 'Teachers' },
      ]}
    >
      {children}
    </DashboardShell>
  )
}
