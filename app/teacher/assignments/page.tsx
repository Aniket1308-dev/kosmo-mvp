import AssignmentsManager from '@/components/teacher/AssignmentsManager'
import { getTeacherAssignmentsData } from '@/lib/queries/teacher'

export default async function TeacherAssignmentsPage() {
  const data = await getTeacherAssignmentsData()

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-kosmo-green-dark">
          Teacher Resource Hub
        </p>
        <h1 className="text-xl font-semibold text-kosmo-navy">Assignments & Grading</h1>
      </div>

      <AssignmentsManager subjects={data.subjects} assignments={data.assignments} />
    </div>
  )
}
