import { request } from '@/api/client';

/* ── Subjects & enrollment ────────────────────────────────────────────── */

export interface FacultyRef {
  _id: string;
  fullName: string;
  email: string;
}

export interface Subject {
  _id: string;
  name: string;
  code?: string;
  faculty: string | FacultyRef;
  level?: string;
  program?: string;
  totalPlannedSessions: number;
  isActive?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface SubjectPayload {
  name: string;
  code?: string;
  facultyId: string;
  level?: string;
  program?: string;
  totalPlannedSessions?: number;
}

export interface SubjectUpdatePayload {
  name?: string;
  code?: string;
  level?: string;
  program?: string;
  totalPlannedSessions?: number;
  isActive?: boolean;
}

export interface EnrolledStudent {
  _id: string;
  fullName: string;
  email: string;
  role: string;
}

/** GET /logbook/subjects — subjects visible to the current user. */
export function getSubjects() {
  return request<Subject[]>({ method: 'GET', url: '/logbook/subjects' });
}

/** POST /logbook/subjects — create a subject (ADMIN). */
export function createSubject(payload: SubjectPayload) {
  return request<Subject>({ method: 'POST', url: '/logbook/subjects', data: payload });
}

/** PUT /logbook/subjects/:id — update a subject (owning FACULTY or ADMIN). */
export function updateSubject(id: string, payload: SubjectUpdatePayload) {
  return request<Subject>({ method: 'PUT', url: `/logbook/subjects/${id}`, data: payload });
}

/** POST /logbook/subjects/:id/enroll — enroll a student (FACULTY/ADMIN). */
export function enrollStudent(subjectId: string, studentId: string) {
  return request<{ _id: string }>({
    method: 'POST',
    url: `/logbook/subjects/${subjectId}/enroll`,
    data: { studentId },
  });
}

/** GET /logbook/subjects/:id/students — enrolled students (FACULTY/ADMIN). */
export function getEnrolledStudents(subjectId: string) {
  return request<EnrolledStudent[]>({ method: 'GET', url: `/logbook/subjects/${subjectId}/students` });
}

/* ── Class logs ───────────────────────────────────────────────────────── */

export interface ClassLog {
  _id: string;
  subject: string;
  faculty: string;
  date: string;
  period: number | string;
  topic: string;
  lessonConducted?: string;
  createdAt?: string;
}

export interface ClassLogPayload {
  subjectId: string;
  date: string;
  period: number | string;
  topic: string;
  lessonConducted?: string;
}

/** POST /logbook/class-logs — add a class-log entry (FACULTY). */
export function createClassLog(payload: ClassLogPayload) {
  return request<ClassLog>({ method: 'POST', url: '/logbook/class-logs', data: payload });
}

/** GET /logbook/class-logs/subject/:id — topics covered (enrolled student / FACULTY). */
export function getClassLogs(subjectId: string) {
  return request<ClassLog[]>({ method: 'GET', url: `/logbook/class-logs/subject/${subjectId}` });
}

/* ── Attendance ───────────────────────────────────────────────────────── */

export type AttendanceStatus = 'PRESENT' | 'ABSENT' | 'LATE';

export interface AttendanceRow {
  studentId: string;
  status: AttendanceStatus;
}

export interface AttendanceStudentResult {
  studentId: string;
  total: number;
  present: number;
  late: number;
  absent: number;
  percent: number;
}

export interface AttendanceResult {
  subject: string;
  students: AttendanceStudentResult[];
}

/** A student's own attendance summary for a subject. */
export interface StudentAttendanceSummary extends AttendanceStudentResult {
  subject: string;
  subjectName: string;
}

/** A roster row in a faculty/manager attendance summary. */
export interface RosterAttendanceSummary extends AttendanceStudentResult {
  fullName: string;
  email: string;
}

export interface AttendanceReportRow extends RosterAttendanceSummary {
  subjectId: string;
  subjectName: string;
  belowMinimum: boolean;
}

export interface AttendanceReport {
  minAttendancePercent: number;
  rows: AttendanceReportRow[];
}

/** POST /logbook/attendance — record attendance for a session (FACULTY). */
export function recordAttendance(logId: string, attendance: AttendanceRow[]) {
  return request<AttendanceResult>({ method: 'POST', url: '/logbook/attendance', data: { logId, attendance } });
}

/** PUT /logbook/attendance/:logId — edit attendance for a session (FACULTY). */
export function editAttendance(logId: string, attendance: AttendanceRow[]) {
  return request<AttendanceResult>({ method: 'PUT', url: `/logbook/attendance/${logId}`, data: { attendance } });
}

/** GET /logbook/attendance/summary — own % (STUDENT) or roster % for a subject (FACULTY/managers). */
export function getAttendanceSummary(subjectId?: string) {
  return request<StudentAttendanceSummary[] | RosterAttendanceSummary[]>({
    method: 'GET',
    url: '/logbook/attendance/summary',
    params: subjectId ? { subjectId } : undefined,
  });
}

/** GET /logbook/attendance/report — flagged report (FACULTY/ADMIN). */
export function getAttendanceReport(subjectId?: string) {
  return request<AttendanceReport>({
    method: 'GET',
    url: '/logbook/attendance/report',
    params: { subjectId: subjectId || undefined, format: 'json' },
  });
}

/* ── Internal marks ───────────────────────────────────────────────────── */

export type InternalMarkComponent = 'QUIZ' | 'MIDTERM' | 'CA';

export interface InternalMarkPayload {
  studentId: string;
  subjectId: string;
  component: InternalMarkComponent;
  marks: number;
  maxMarks: number;
}

export interface InternalMarkComponentScore {
  component: InternalMarkComponent;
  marks: number;
  maxMarks: number;
}

export interface InternalMarksBySubject {
  subjectId: string;
  subjectName: string;
  components: InternalMarkComponentScore[];
  total: number;
  maxTotal: number;
}

/** POST /logbook/internal-marks — record/update a component score (FACULTY). */
export function recordInternalMarks(payload: InternalMarkPayload) {
  return request<unknown>({ method: 'POST', url: '/logbook/internal-marks', data: payload });
}

/** GET /logbook/internal-marks/student/:id — a student's internal marks (self / FACULTY). */
export function getInternalMarks(studentId: string, subjectId?: string) {
  return request<InternalMarksBySubject[]>({
    method: 'GET',
    url: `/logbook/internal-marks/student/${studentId}`,
    params: subjectId ? { subjectId } : undefined,
  });
}

/* ── Assignments ──────────────────────────────────────────────────────── */

export interface Assignment {
  _id: string;
  subject: string;
  title: string;
  description?: string;
  dueDate: string;
  maxMarks: number;
  createdBy?: string;
}

export interface AssignmentPayload {
  subjectId: string;
  title: string;
  description?: string;
  dueDate: string;
  maxMarks: number;
}

export interface AssignmentMarkInput {
  studentId: string;
  marks: number;
}

export interface AssignmentMarkView {
  assignmentId: string;
  title: string;
  dueDate: string;
  maxMarks: number;
  marks: number | null;
  submittedAt: string | null;
  classAverage: number | null;
}

/** POST /logbook/assignments — create an assignment (FACULTY). */
export function createAssignment(payload: AssignmentPayload) {
  return request<Assignment>({ method: 'POST', url: '/logbook/assignments', data: payload });
}

/** POST /logbook/assignments/:id/marks — record marks for enrolled students (FACULTY). */
export function recordAssignmentMarks(assignmentId: string, marks: AssignmentMarkInput[]) {
  return request<unknown>({ method: 'POST', url: `/logbook/assignments/${assignmentId}/marks`, data: { marks } });
}

/** GET /logbook/assignments/student/:id — a student's assignment marks (self / FACULTY). */
export function getAssignmentMarks(studentId: string, subjectId?: string) {
  return request<AssignmentMarkView[]>({
    method: 'GET',
    url: `/logbook/assignments/student/${studentId}`,
    params: subjectId ? { subjectId } : undefined,
  });
}

/* ── Course progress ──────────────────────────────────────────────────── */

export interface SubjectProgress {
  subject: { id: string; name: string; totalPlannedSessions: number };
  topicsCovered: number;
  percentComplete: number | null;
  classAverageAttendance: number;
  myAttendance?: AttendanceStudentResult;
  internalMarks?: InternalMarksBySubject | null;
  assignmentMarks?: AssignmentMarkView[];
  classAttendance?: RosterAttendanceSummary[];
}

/** GET /logbook/progress/subject/:id — course progress + analytics (enrolled student / FACULTY / managers). */
export function getSubjectProgress(subjectId: string) {
  return request<SubjectProgress>({ method: 'GET', url: `/logbook/progress/subject/${subjectId}` });
}
