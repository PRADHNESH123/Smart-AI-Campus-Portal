// Bidirectional mappers between Supabase Postgres (snake_case) and Portal UI (camelCase)

export const mapStudentFromDb = (row) => {
  if (!row) return null;
  return {
    registerNumber: row.register_number,
    studentId: row.register_number,
    name: row.name,
    department: row.department,
    deptShort: row.dept_short,
    program: row.program,
    year: row.year,
    semester: row.semester,
    section: row.section,
    batch: row.batch,
    email: row.email,
    phone: row.phone,
    bloodGroup: row.blood_group,
    advisor: row.advisor,
    avatar: row.avatar || '',
    cgpa: row.cgpa,
    attendance: row.attendance,
    enrolledCredits: row.enrolled_credits,
    address: row.address
  };
};

export const mapStudentToDb = (s) => ({
  register_number: s.registerNumber,
  name: s.name,
  department: s.department || 'Computer Science and Engineering',
  dept_short: s.deptShort || 'CSE',
  program: s.program || 'B.Tech Computer Science and Engineering',
  year: s.year || '3rd Year',
  semester: s.semester || 'Semester 5',
  section: s.section || 'B',
  batch: s.batch || '2024 - 2028',
  email: s.email || '',
  phone: s.phone || '',
  blood_group: s.bloodGroup || '',
  advisor: s.advisor || '',
  avatar: s.avatar || '',
  cgpa: String(s.cgpa || ''),
  attendance: String(s.attendance || ''),
  enrolled_credits: Number(s.enrolledCredits) || 20,
  address: s.address || '',
  updated_at: new Date().toISOString()
});

export const mapAnnouncementFromDb = (row) => ({
  id: row.id,
  title: row.title,
  content: row.content,
  message: row.content,
  category: row.category,
  priority: row.priority,
  date: row.date_label,
  time: row.time_label || '',
  author: row.author,
  designation: row.designation,
  audience: row.audience,
  target: row.audience,
  audienceType: row.audience_type,
  targetYears: Array.isArray(row.target_years) ? row.target_years : [],
  status: row.status
});

export const mapAnnouncementToDb = (a) => ({
  id: a.id,
  title: a.title,
  content: a.content || a.message || '',
  category: a.category || 'Department',
  priority: a.priority || 'High',
  date_label: a.date || '',
  time_label: a.time || '',
  author: a.author || 'Dr. P. Deepalakshmi',
  designation: a.designation || 'Professor & Head of Department, CSE',
  audience: a.audience || 'All (Students & Faculty)',
  audience_type: a.audienceType || 'all',
  target_years: Array.isArray(a.targetYears) ? a.targetYears : [],
  status: a.status || 'Published'
});

export const mapEventFromDb = (row) => ({
  id: row.id,
  name: row.name,
  category: row.category,
  status: row.status,
  date: row.date_label,
  time: row.time_label || '',
  venue: row.venue || '',
  organizer: row.organizer || '',
  deadline: row.deadline || '',
  shortDescription: row.short_description || '',
  description: row.description || '',
  rules: Array.isArray(row.rules) ? row.rules : [],
  posterGradient: row.poster_gradient || 'from-indigo-600 via-purple-700 to-blue-900',
  posterEmoji: row.poster_emoji || '🚀',
  registered: Boolean(row.registered),
  registeredAt: row.registered_at || null,
  approved: row.approved !== false,
  approvalStatus: row.approval_status || 'Approved',
  submittedBy: row.submitted_by || undefined,
  submittedDate: row.submitted_date || undefined,
  approvedBy: row.approved_by || undefined,
  approvedAt: row.approved_at || undefined
});

export const mapEventToDb = (e) => ({
  id: e.id,
  name: e.name,
  category: e.category || 'Technical',
  status: e.status || 'Upcoming',
  date_label: e.date || '',
  time_label: e.time || '',
  venue: e.venue || '',
  organizer: e.organizer || 'Department of Computer Science & Engineering',
  deadline: e.deadline || '',
  short_description: e.shortDescription || '',
  description: e.description || '',
  rules: Array.isArray(e.rules) ? e.rules : [],
  poster_gradient: e.posterGradient || 'from-indigo-600 via-purple-700 to-blue-900',
  poster_emoji: e.posterEmoji || '🚀',
  registered: Boolean(e.registered),
  registered_at: e.registeredAt || null,
  approved: e.approved !== false,
  approval_status: e.approvalStatus || 'Approved',
  submitted_by: e.submittedBy || null,
  submitted_date: e.submittedDate || null,
  approved_by: e.approvedBy || null,
  approved_at: e.approvedAt || null
});

export const mapNotificationFromDb = (row) => ({
  id: row.id,
  title: row.title,
  category: row.category,
  message: row.message,
  description: row.message,
  date: row.date_label,
  time: row.time_label || '',
  read: Boolean(row.read),
  priority: row.priority || 'medium',
  source: row.source || undefined,
  author: row.author || undefined,
  audience: row.audience || 'All (Students & Faculty)',
  audienceType: row.audience_type || 'all',
  targetYears: Array.isArray(row.target_years) ? row.target_years : []
});

export const mapNotificationToDb = (n) => ({
  id: n.id,
  title: n.title,
  category: n.category || 'Department',
  message: n.message || n.description || '',
  date_label: n.date || 'Just now',
  time_label: n.time || '',
  read: Boolean(n.read),
  priority: n.priority || 'medium',
  source: n.source || null,
  author: n.author || null,
  audience: n.audience || 'All (Students & Faculty)',
  audience_type: n.audienceType || 'all',
  target_years: Array.isArray(n.targetYears) ? n.targetYears : []
});

export const mapLeaveFromDb = (row) => ({
  id: row.id,
  student: row.student,
  reg: row.reg,
  batch: row.batch,
  dept: row.dept,
  type: row.type,
  from: row.from_date,
  to: row.to_date,
  days: row.days,
  reason: row.reason,
  parentPhone: row.parent_phone || '',
  status: row.status,
  applied: row.applied,
  remark: row.remark || '',
  approvedBy: row.approved_by || null
});

export const mapLeaveToDb = (l) => ({
  id: l.id,
  student: l.student,
  reg: l.reg,
  batch: l.batch || '24S02',
  dept: l.dept || 'CSE',
  type: l.type,
  from_date: l.from,
  to_date: l.to,
  days: Number(l.days) || 1,
  reason: l.reason || '',
  parent_phone: l.parentPhone || '',
  status: l.status || 'Pending',
  applied: l.applied || '',
  remark: l.remark || '',
  approved_by: l.approvedBy || null
});

export const mapAssignmentFromDb = (row) => ({
  id: row.id,
  title: row.title,
  subject: row.subject,
  subjectCode: row.subject_code,
  faculty: row.faculty,
  batch: row.batch,
  type: row.type,
  description: row.description,
  dueDate: row.due_date,
  postedDate: row.posted_date,
  maxMarks: row.max_marks,
  status: row.status,
  submittedDate: row.submitted_date || undefined,
  submittedFile: row.submitted_file || undefined,
  priority: row.priority,
  attachments: Array.isArray(row.attachments) ? row.attachments : [],
  submissionsCount: row.submissions_count,
  totalStudents: row.total_students,
  instructions: row.instructions
});

export const mapAssignmentToDb = (a) => ({
  id: a.id,
  title: a.title,
  subject: a.subject || 'Deep Learning',
  subject_code: a.subjectCode || '3-CSE-DL',
  faculty: a.faculty || 'Dr. K. Senthil Nathan',
  batch: a.batch || '24S02',
  type: a.type || 'Coding Assignment',
  description: a.description || '',
  due_date: a.dueDate || '',
  posted_date: a.postedDate || '',
  max_marks: Number(a.maxMarks) || 25,
  status: a.status || 'Pending',
  submitted_date: a.submittedDate || null,
  submitted_file: a.submittedFile || null,
  priority: a.priority || 'high',
  attachments: Array.isArray(a.attachments) ? a.attachments : [],
  submissions_count: Number(a.submissionsCount) || 0,
  total_students: Number(a.totalStudents) || 30,
  instructions: a.instructions || ''
});

export const mapActivityFromDb = (row) => ({
  id: row.id,
  action: row.action,
  details: row.details,
  timestamp: row.timestamp_label,
  category: row.category,
  icon: row.icon
});

export const mapActivityToDb = (act) => ({
  id: act.id,
  action: act.action,
  details: act.details,
  timestamp_label: act.timestamp || 'Just now',
  category: act.category || 'General',
  icon: act.icon || 'Activity'
});
