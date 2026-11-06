import { CalendarCheck, AlertTriangle, ClipboardList, IndianRupee } from 'lucide-react'
import StatCard from '@/components/StatCard'
import SubjectsTable from '@/components/SubjectsTable'
import PendingAssignments from '@/components/PendingAssignments'
import {
  ATTENDANCE_THRESHOLD,
  getSubjectAttendance,
  getPendingAssignments,
  getFeesSummary,
  getLatestResults,
} from '@/lib/queries/student'

function formatDate(iso: string) {
  return new Date(`${iso}T00:00:00`).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
  })
}

export default async function StudentPage() {
  const [attendance, pending, fees, results] = await Promise.all([
    getSubjectAttendance(),
    getPendingAssignments(),
    getFeesSummary(),
    getLatestResults(),
  ])

  const totalPresent = attendance.reduce((sum, a) => sum + a.present, 0)
  const totalClasses = attendance.reduce((sum, a) => sum + a.total, 0)
  const overall = totalClasses === 0 ? 0 : Math.round((totalPresent * 1000) / totalClasses) / 10

  const dangerSubjects = attendance.filter((a) => a.isDanger)

  const nextDue = pending
    .map((p) => p.dueDate)
    .filter((d): d is string => d !== null)
    .sort()[0]

  return (
    <div className="space-y-6">
    <h1 className="text-xl font-semibold text-kosmo-navy">Overview</h1>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          icon={<CalendarCheck size={24} />}
          label="Overall attendance"
          value={`${overall}%`}
          status={`${totalPresent} of ${totalClasses} classes attended`}
          tone={overall < ATTENDANCE_THRESHOLD ? 'danger' : 'ok'}
        />
        <StatCard
          icon={<AlertTriangle size={24} />}
          label="Subjects below 75%"
          value={String(dangerSubjects.length)}
          status={
            dangerSubjects.length === 0
              ? 'All subjects on track'
              : `Needs attention: ${dangerSubjects.map((s) => s.subjectName).join(', ')}`
          }
          tone={dangerSubjects.length > 0 ? 'danger' : 'ok'}
        />
        <StatCard
          icon={<ClipboardList size={24} />}
          label="Pending assignments"
          value={String(pending.length)}
          status={nextDue ? `Next due ${formatDate(nextDue)}` : 'Nothing pending'}
        />
        <StatCard
          icon={<IndianRupee size={24} />}
          label="Fees due"
          value={`₹${fees.pendingAmount.toLocaleString('en-IN')}`}
          status={
            fees.pendingCount === 0
              ? 'All fees paid'
              : fees.overdueCount > 0
                ? `${fees.overdueCount} overdue`
                : `${fees.pendingCount} pending, none overdue`
          }
          tone={fees.overdueCount > 0 ? 'danger' : 'ok'}
        />
      </div>

      <SubjectsTable attendance={attendance} results={results} />  
      <PendingAssignments items={pending} />  
    </div>
  )
}