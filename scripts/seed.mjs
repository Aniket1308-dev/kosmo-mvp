import { createClient } from '@supabase/supabase-js';

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!url || !key) {
  console.error('Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY');
  process.exit(1);
}

const admin = createClient(url, key, {
  auth: { autoRefreshToken: false, persistSession: false },
});

const PASSWORD = 'Kosmo@2026';
const DEMO_DOMAIN = '@kosmo.demo';

// 12-digit fake Aadhaar: prefix digit + 11-digit counter
const aadhaar = (prefix, n) => `${prefix}${String(n).padStart(11, '0')}`;

function fail(message, error) {
  console.error(message, error?.message ?? error);
  process.exit(1);
}

async function insert(table, rows) {
  const { data, error } = await admin.from(table).insert(rows).select();
  if (error) fail(`Insert into ${table} failed:`, error);
  return data;
}

async function wipe(table) {
  const { error } = await admin.from(table).delete().not('id', 'is', null);
  if (error) fail(`Wipe of ${table} failed:`, error);
}

async function createDemoUser(email, role, fullName, kosmoId) {
  const { data, error } = await admin.auth.admin.createUser({
    email,
    password: PASSWORD,
    email_confirm: true,
  });
  if (error) fail(`Creating auth user ${email} failed:`, error);

  const { error: profileError } = await admin
    .from('profiles')
    .upsert({ id: data.user.id, role, full_name: fullName, kosmo_id: kosmoId });
  if (profileError) fail(`Profile for ${email} failed:`, profileError);

  return data.user.id;
}

// ---------- 1. Reset (children first, then parents, then auth users) ----------
const tablesInDeleteOrder = [
  'assignment_submissions',
  'assignments',
  'attendance',
  'results',
  'fees',
  'internships',
  'guardians',
  'students',
  'subjects',
  'teachers',
];
for (const table of tablesInDeleteOrder) await wipe(table);

const { data: userList, error: listError } = await admin.auth.admin.listUsers({ perPage: 1000 });
if (listError) fail('Listing users failed:', listError);
for (const u of userList.users.filter((u) => u.email?.endsWith(DEMO_DOMAIN))) {
  const { error } = await admin.auth.admin.deleteUser(u.id);
  if (error) fail(`Deleting ${u.email} failed:`, error);
}
console.log('Reset done');

// ---------- 2. Demo logins + profiles ----------
const studentUserId = await createDemoUser('student@kosmo.demo', 'student', 'Aarav Sharma', 'KOSMO-S001');
const teacherUserId = await createDemoUser('teacher@kosmo.demo', 'teacher', 'Meera Nair', 'KOSMO-T001');
const hodUserId = await createDemoUser('hod@kosmo.demo', 'hod', 'Dr. Sunita Kulkarni', 'KOSMO-H001');
console.log('Auth users and profiles created');

// ---------- 3. Teachers and subjects ----------
const teachers = await insert('teachers', [
  { profile_id: teacherUserId, name: 'Meera Nair', qualification: 'M.Sc. Mathematics, B.Ed', specialization: 'Mathematics' },
  { profile_id: null, name: 'Vikram Deshmukh', qualification: 'M.Sc. Physics, B.Ed', specialization: 'Science' },
]);
const [meera, vikram] = teachers;

const subjects = await insert('subjects', [
  { name: 'Mathematics', teacher_id: meera.id, class_level: 8 },
  { name: 'Science', teacher_id: vikram.id, class_level: 8 },
  { name: 'English', teacher_id: meera.id, class_level: 8 },
]);

// ---------- 4. Students and guardians ----------
const students = await insert('students', [
  { profile_id: studentUserId, name: 'Aarav Sharma', phone: '9000000001', aadhaar_number: aadhaar(2, 1), class_level: 8, address: '12 MG Road, Pune' },
  { profile_id: null, name: 'Diya Patil', phone: '9000000002', aadhaar_number: aadhaar(2, 2), class_level: 8, address: '7 FC Road, Pune' },
  { profile_id: null, name: 'Kabir Joshi', phone: '9000000003', aadhaar_number: aadhaar(2, 3), class_level: 8, address: '34 Baner Road, Pune' },
  { profile_id: null, name: 'Ananya Iyer', phone: '9000000004', aadhaar_number: aadhaar(2, 4), class_level: 8, address: '5 Aundh Road, Pune' },
  { profile_id: null, name: 'Neil Mehta', phone: '9000000005', aadhaar_number: aadhaar(2, 5), class_level: 8, address: '21 Kothrud, Pune' },
]);

const guardianInfo = [
  ['Sanjay Sharma', 'father'],
  ['Rekha Patil', 'mother'],
  ['Amit Joshi', 'father'],
  ['Lakshmi Iyer', 'mother'],
  ['Pooja Mehta', 'guardian'],
];
await insert(
  'guardians',
  students.map((s, i) => ({
    student_id: s.id,
    name: guardianInfo[i][0],
    relation: guardianInfo[i][1],
    phone: `9100000${String(i + 1).padStart(3, '0')}`,
    aadhaar_number: aadhaar(3, i + 1),
  }))
);

console.log('Teachers, subjects, students and guardians created');
console.log({ hodUserId, teachers: teachers.length, subjects: subjects.length, students: students.length });

// ---------- 5. Date helpers ----------
const isoDate = (d) => d.toISOString().slice(0, 10);
const addDays = (n) => {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return isoDate(d);
};

// last 20 weekdays, oldest first
const schoolDays = [];
const cursor = new Date();
while (schoolDays.length < 20) {
  const day = cursor.getDay();
  if (day !== 0 && day !== 6) schoolDays.unshift(isoDate(cursor));
  cursor.setDate(cursor.getDate() - 1);
}

// ---------- 6. Attendance ----------
// absences[studentIndex] = [Mathematics, Science, English] absent days out of 20
const absences = [
  [1, 6, 2], // Aarav: Science = 70% -> danger flag
  [1, 1, 0], // Diya
  [6, 5, 7], // Kabir: 70%, 75%, 65%
  [2, 3, 2], // Ananya
  [4, 2, 3], // Neil
];
const attendanceRows = [];
students.forEach((student, si) => {
  subjects.forEach((subject, sj) => {
    const absentDays = new Set();
    for (let j = 0; j < absences[si][sj]; j++) absentDays.add((j * 3 + si * 2 + sj) % 20);
    schoolDays.forEach((date, di) => {
      attendanceRows.push({
        student_id: student.id,
        subject_id: subject.id,
        date,
        status: absentDays.has(di) ? 'absent' : 'present',
      });
    });
  });
});
await insert('attendance', attendanceRows);
console.log('Attendance created:', attendanceRows.length);

// ---------- 7. Assignments + submissions ----------
const assignmentDefs = [
  { sj: 0, title: 'Algebra Worksheet 1', due: -7 },
  { sj: 0, title: 'Geometry Practice Set', due: 7 },
  { sj: 1, title: 'Lab Report: Force and Motion', due: -7 },
  { sj: 1, title: 'Chapter 5 Diagram Project', due: 7 },
  { sj: 2, title: 'Book Review Essay', due: -7 },
  { sj: 2, title: 'Grammar Exercises Unit 3', due: 7 },
];
const assignments = await insert(
  'assignments',
  assignmentDefs.map((a) => ({
    subject_id: subjects[a.sj].id,
    title: a.title,
    description: `Demo assignment: ${a.title}`,
    due_date: addDays(a.due),
  }))
);

const pastStatuses = ['graded', 'graded', 'late', 'submitted', 'pending'];
const pastMarks = [9, 8, null, null, null]; // out of 10
const submissionRows = [];
assignments.forEach((assignment, ai) => {
  const isPast = assignmentDefs[ai].due < 0;
  students.forEach((student, si) => {
    let status = 'pending';
    let marks = null;
    if (isPast) {
      status = pastStatuses[si];
      marks = status === 'graded' ? pastMarks[si] : null;
    } else if (si === 0) {
      status = 'submitted';
    }
    submissionRows.push({
      assignment_id: assignment.id,
      student_id: student.id,
      status,
      marks,
      submitted_at: status === 'pending' ? null : new Date().toISOString(),
    });
  });
});
await insert('assignment_submissions', submissionRows);
console.log('Assignments and submissions created:', assignments.length, submissionRows.length);

// ---------- 8. Results ----------
// [studentIndex] = [Mathematics, Science, English]
const unitTest = [[22, 18, 21], [24, 23, 22], [14, 12, 15], [19, 20, 23], [17, 16, 18]]; // out of 25
const midTerm = [[44, 36, 42], [47, 45, 46], [28, 25, 30], [38, 41, 45], [34, 31, 36]]; // out of 50
const resultRows = [];
students.forEach((student, si) => {
  subjects.forEach((subject, sj) => {
    resultRows.push({ student_id: student.id, subject_id: subject.id, exam_name: 'Unit Test 1', marks_obtained: unitTest[si][sj], max_marks: 25 });
    resultRows.push({ student_id: student.id, subject_id: subject.id, exam_name: 'Mid-term', marks_obtained: midTerm[si][sj], max_marks: 50 });
  });
});
await insert('results', resultRows);
console.log('Results created:', resultRows.length);

// ---------- 9. Fees ----------
const feeRows = [];
students.forEach((student, si) => {
  feeRows.push({
    student_id: student.id,
    fee_type: 'Tuition Fee - Term 1',
    amount: 25000,
    due_date: addDays(-30),
    status: si === 2 ? 'pending' : 'paid', // Kabir is overdue
  });
  feeRows.push({
    student_id: student.id,
    fee_type: 'Tuition Fee - Term 2',
    amount: 25000,
    due_date: addDays(60),
    status: 'pending',
  });
});
await insert('fees', feeRows);
console.log('Fees created:', feeRows.length);

// ---------- 10. Internships ----------
await insert('internships', [
  { student_id: students[0].id, title: 'Summer Coding Camp', organization: 'Demo Tech Labs', start_date: addDays(-90), end_date: addDays(-60), status: 'completed' },
  { student_id: students[1].id, title: 'Library Volunteer Program', organization: 'City Public Library', start_date: addDays(-20), end_date: null, status: 'ongoing' },
]);
console.log('Internships created: 2');

console.log('Seed complete');