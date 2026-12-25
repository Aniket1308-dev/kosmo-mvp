import AttendanceMarker from '@/components/teacher/AttendanceMarker'
import { getTeacherAttendanceData } from '@/lib/queries/teacher'

export default async function TeacherAttendancePage() {
  const data = await getTeacherAttendanceData()

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-kosmo-green-dark">
          Teacher Resource Hub
        </p>
        <h1 className="text-xl font-semibold text-kosmo-navy">Daily Attendance</h1>
      </div>

      <AttendanceMarker data={data} />
    </div>
  )
}
