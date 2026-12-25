import DashboardShell from '@/components/DashboardShell'

export default function TeacherLayout({ children }: { children: React.ReactNode }) {
  return (
    <DashboardShell
      roleLabel="Teacher"
      links={[
        { href: '/teacher', label: 'Overview' },
        { href: '/teacher/attendance', label: 'Attendance' },
        { href: '/teacher/assignments', label: 'Assignments' },
      ]}
    >
      {children}
    </DashboardShell>
  )
}
