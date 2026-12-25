import DashboardShell from '@/components/DashboardShell'

export default function StudentLayout({ children }: { children: React.ReactNode }) {
  return (
    <DashboardShell
      roleLabel="Student"
      links={[
        { href: '/student', label: 'Overview' },
        { href: '/student/outline', label: 'Success Outline' },
      ]}
    >
      {children}
    </DashboardShell>
  )
}