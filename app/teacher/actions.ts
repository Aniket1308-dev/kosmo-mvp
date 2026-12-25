'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'

export type ActionResult = { ok: true; message: string } | { ok: false; error: string }

export async function saveAttendanceAction(
  subjectId: string,
  date: string,
  entries: { studentId: string; status: 'present' | 'absent' }[]
): Promise<ActionResult> {
  if (!subjectId || !date || entries.length === 0) {
    return { ok: false, error: 'Subject, date, and at least one student are required.' }
  }

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { ok: false, error: 'Not signed in.' }

  // Look up existing rows for this subject + date so we update instead of duplicating
  const { data: existingRows, error: fetchError } = await supabase
    .from('attendance')
    .select('id, student_id')
    .eq('subject_id', subjectId)
    .eq('date', date)

  if (fetchError) return { ok: false, error: fetchError.message }

  const existingByStudent = new Map(
    (existingRows ?? []).map((r) => [r.student_id as string, r.id as string])
  )

  const toInsert: { student_id: string; subject_id: string; date: string; status: string }[] = []
  const updates: PromiseLike<{ error: { message: string } | null }>[] = []

  for (const entry of entries) {
    const existingId = existingByStudent.get(entry.studentId)
    if (existingId) {
      updates.push(
        supabase.from('attendance').update({ status: entry.status }).eq('id', existingId)
      )
    } else {
      toInsert.push({
        student_id: entry.studentId,
        subject_id: subjectId,
        date,
        status: entry.status,
      })
    }
  }

  if (updates.length > 0) {
    const results = await Promise.all(updates)
    const firstErr = results.find((r) => r.error)?.error
    if (firstErr) return { ok: false, error: firstErr.message }
  }

  if (toInsert.length > 0) {
    const { error: insertError } = await supabase.from('attendance').insert(toInsert)
    if (insertError) return { ok: false, error: insertError.message }
  }

  revalidatePath('/teacher')
  revalidatePath('/teacher/attendance')
  revalidatePath('/student')
  revalidatePath('/hod')
  return { ok: true, message: `Saved attendance for ${entries.length} students on ${date}.` }
}

export async function createAssignmentAction(
  subjectId: string,
  title: string,
  description: string,
  dueDate: string
): Promise<ActionResult> {
  const trimmedTitle = title.trim()
  if (!subjectId || !trimmedTitle) {
    return { ok: false, error: 'Subject and title are required.' }
  }

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { ok: false, error: 'Not signed in.' }

  const { data: subject, error: subjectErr } = await supabase
    .from('subjects')
    .select('id, class_level')
    .eq('id', subjectId)
    .maybeSingle()

  if (subjectErr || !subject) {
    return { ok: false, error: subjectErr?.message ?? 'Subject not found.' }
  }

  const { data: assignment, error: insertErr } = await supabase
    .from('assignments')
    .insert({
      subject_id: subjectId,
      title: trimmedTitle,
      description: description.trim() || null,
      due_date: dueDate || null,
    })
    .select('id')
    .single()

  if (insertErr || !assignment) {
    return { ok: false, error: insertErr?.message ?? 'Failed to create assignment.' }
  }

  // Create pending submission records for all students in this class level
  const { data: students } = await supabase
    .from('students')
    .select('id')
    .eq('class_level', subject.class_level)

  if (students && students.length > 0) {
    const { error: subErr } = await supabase.from('assignment_submissions').insert(
      students.map((st) => ({
        assignment_id: assignment.id,
        student_id: st.id,
        status: 'pending',
        marks: null,
        submitted_at: null,
      }))
    )
    if (subErr) {
      return {
        ok: false,
        error: `Assignment created, but student rows failed: ${subErr.message}`,
      }
    }
  }

  revalidatePath('/teacher')
  revalidatePath('/teacher/assignments')
  revalidatePath('/student')
  return { ok: true, message: `Created "${trimmedTitle}".` }
}

export async function gradeSubmissionAction(
  submissionId: string,
  marks: number
): Promise<ActionResult> {
  if (!submissionId || Number.isNaN(marks) || marks < 0 || marks > 100) {
    return { ok: false, error: 'Enter a valid score between 0 and 100.' }
  }

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { ok: false, error: 'Not signed in.' }

  const { error } = await supabase
    .from('assignment_submissions')
    .update({ status: 'graded', marks })
    .eq('id', submissionId)

  if (error) return { ok: false, error: error.message }

  revalidatePath('/teacher')
  revalidatePath('/teacher/assignments')
  revalidatePath('/student')
  return { ok: true, message: 'Submission graded.' }
}
