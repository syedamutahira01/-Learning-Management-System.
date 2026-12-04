const router = require('express').Router();
const { z } = require('zod'), bcrypt = require('bcryptjs');
const pool = require('../db');
const { auth, role, wrap, validate, httpErr } = require('../middleware');
const { notify } = require('../notify');

const q = (sql, p) => pool.query(sql, p).then((r) => r.rows);
const enrolledIds = async (cid) => (await q('SELECT student_id FROM enrollments WHERE course_id=$1', [cid])).map((r) => r.student_id);

router.use(auth);

// Role-based course access: admin always; teacher only for own courses; student read-only when enrolled.
async function access(user, courseId, write = false) {
  const [c] = await q('SELECT * FROM courses WHERE id=$1', [courseId]);
  if (!c) throw httpErr(404, 'Course not found');
  if (user.role === 'admin' || (user.role === 'teacher' && c.teacher_id === user.id)) return c;
  if (!write && user.role === 'student') {
    const [e] = await q('SELECT 1 FROM enrollments WHERE course_id=$1 AND student_id=$2', [courseId, user.id]);
    if (e) return c;
  }
  throw httpErr(403, 'Access is denied');
}

/* ---------- Admin: semesters & users ---------- */
router.get('/semesters', wrap(async (req, res) => res.json(await q('SELECT * FROM semesters ORDER BY start_date DESC'))));
router.post('/semesters', role('admin'),
  validate(z.object({ name: z.string().min(2), start_date: z.string().date(), end_date: z.string().date() })),
  wrap(async (req, res) => {
    const b = req.body;
    if (b.end_date <= b.start_date) throw httpErr(400, 'End date must be after start date');
    const [s] = await q('INSERT INTO semesters(name,start_date,end_date) VALUES($1,$2,$3) RETURNING *', [b.name, b.start_date, b.end_date]);
    res.status(201).json(s);
  }));

router.get('/users', role('admin'), wrap(async (req, res) =>
  res.json(await q('SELECT id,name,email,role,created_at FROM users ORDER BY role,name'))));
router.post('/users', role('admin'),
  validate(z.object({ name: z.string().min(2), email: z.string().email(), password: z.string().min(6), role: z.enum(['admin', 'teacher', 'student']) })),
  wrap(async (req, res) => {
    const b = req.body;
    const [u] = await q('INSERT INTO users(name,email,password_hash,role) VALUES($1,$2,$3,$4) RETURNING id,name,email,role',
      [b.name, b.email.toLowerCase(), await bcrypt.hash(b.password, 10), b.role]);
    res.status(201).json(u);
  }));
router.delete('/users/:id', role('admin'), wrap(async (req, res) => {
  if (+req.params.id === req.user.id) throw httpErr(400, 'You cannot delete your own account');
  await q('DELETE FROM users WHERE id=$1', [req.params.id]);
  res.json({ ok: true });
}));

/* ---------- Courses & enrollment ---------- */
const BASE = `SELECT c.*, u.name AS teacher_name, s.name AS semester_name,
  (SELECT count(*)::int FROM enrollments e WHERE e.course_id=c.id) AS students
  FROM courses c JOIN users u ON u.id=c.teacher_id JOIN semesters s ON s.id=c.semester_id`;

router.get('/courses', wrap(async (req, res) => {
  const u = req.user;
  if (u.role === 'admin') return res.json(await q(BASE + ' ORDER BY c.code'));
  if (u.role === 'teacher') return res.json(await q(BASE + ' WHERE c.teacher_id=$1 ORDER BY c.code', [u.id]));
  res.json(await q(`SELECT x.*, EXISTS(SELECT 1 FROM enrollments e WHERE e.course_id=x.id AND e.student_id=$1) AS enrolled
    FROM (${BASE}) x ORDER BY x.code`, [u.id]));
}));
router.post('/courses', role('admin'),
  validate(z.object({
    code: z.string().min(2), title: z.string().min(3), description: z.string().optional().default(''),
    credits: z.coerce.number().int().min(1).max(6), teacher_id: z.coerce.number().int(), semester_id: z.coerce.number().int(),
  })),
  wrap(async (req, res) => {
    const b = req.body;
    const [t] = await q("SELECT id FROM users WHERE id=$1 AND role='teacher'", [b.teacher_id]);
    if (!t) throw httpErr(400, 'Selected user is not a teacher');
    const [c] = await q('INSERT INTO courses(code,title,description,credits,teacher_id,semester_id) VALUES($1,$2,$3,$4,$5,$6) RETURNING *',
      [b.code.toUpperCase(), b.title, b.description, b.credits, b.teacher_id, b.semester_id]);
    notify([b.teacher_id], 'New course assigned', `${c.code} – ${c.title}`);
    res.status(201).json(c);
  }));
router.delete('/courses/:id', role('admin'), wrap(async (req, res) => {
  await q('DELETE FROM courses WHERE id=$1', [req.params.id]);
  res.json({ ok: true });
}));
router.get('/courses/:id', wrap(async (req, res) => {
  await access(req.user, req.params.id);
  const [c] = await q(BASE + ' WHERE c.id=$1', [req.params.id]);
  res.json(c);
}));
router.post('/courses/:id/enroll', role('student'), wrap(async (req, res) => {
  const [c] = await q('SELECT * FROM courses WHERE id=$1', [req.params.id]);
  if (!c) throw httpErr(404, 'Course not found');
  await q('INSERT INTO enrollments(course_id,student_id) VALUES($1,$2)', [c.id, req.user.id]);
  notify([c.teacher_id], 'New enrollment', `${req.user.name} enrolled in ${c.code}`);
  res.status(201).json({ ok: true });
}));
router.delete('/courses/:id/enroll', role('student'), wrap(async (req, res) => {
  await q('DELETE FROM enrollments WHERE course_id=$1 AND student_id=$2', [req.params.id, req.user.id]);
  res.json({ ok: true });
}));
router.get('/courses/:id/students', role('admin', 'teacher'), wrap(async (req, res) => {
  await access(req.user, req.params.id, true);
  res.json(await q(`SELECT u.id,u.name,u.email FROM enrollments e JOIN users u ON u.id=e.student_id WHERE e.course_id=$1 ORDER BY u.name`, [req.params.id]));
}));

/* ---------- Materials ---------- */
router.get('/courses/:id/materials', wrap(async (req, res) => {
  await access(req.user, req.params.id);
  res.json(await q('SELECT * FROM materials WHERE course_id=$1 ORDER BY created_at DESC', [req.params.id]));
}));
router.post('/courses/:id/materials', role('admin', 'teacher'),
  validate(z.object({ title: z.string().min(2), url: z.string().url(), type: z.enum(['pdf', 'video', 'slides', 'link']).default('link') })),
  wrap(async (req, res) => {
    const c = await access(req.user, req.params.id, true);
    const [m] = await q('INSERT INTO materials(course_id,title,url,type) VALUES($1,$2,$3,$4) RETURNING *', [c.id, req.body.title, req.body.url, req.body.type]);
    notify(await enrolledIds(c.id), 'New material', `${c.code}: ${m.title}`);
    res.status(201).json(m);
  }));
router.delete('/materials/:id', role('admin', 'teacher'), wrap(async (req, res) => {
  const [m] = await q('SELECT course_id FROM materials WHERE id=$1', [req.params.id]);
  if (!m) throw httpErr(404, 'Material not found');
  await access(req.user, m.course_id, true);
  await q('DELETE FROM materials WHERE id=$1', [req.params.id]);
  res.json({ ok: true });
}));

/* ---------- Assignments ---------- */
router.get('/courses/:id/assignments', wrap(async (req, res) => {
  await access(req.user, req.params.id);
  res.json(await q(`SELECT a.*, (SELECT row_to_json(s) FROM submissions s WHERE s.assignment_id=a.id AND s.student_id=$2) AS submission,
    (SELECT count(*)::int FROM submissions s WHERE s.assignment_id=a.id) AS submission_count
    FROM assignments a WHERE a.course_id=$1 ORDER BY a.due_date`, [req.params.id, req.user.id]));
}));
router.post('/courses/:id/assignments', role('admin', 'teacher'),
  validate(z.object({ title: z.string().min(3), description: z.string().optional().default(''), due_date: z.string().min(8), max_marks: z.coerce.number().int().min(1).max(1000) })),
  wrap(async (req, res) => {
    const c = await access(req.user, req.params.id, true);
    const b = req.body;
    if (isNaN(Date.parse(b.due_date))) throw httpErr(400, 'Invalid due date');
    const [a] = await q('INSERT INTO assignments(course_id,title,description,due_date,max_marks) VALUES($1,$2,$3,$4,$5) RETURNING *',
      [c.id, b.title, b.description, b.due_date, b.max_marks]);
    notify(await enrolledIds(c.id), 'New assignment', `${c.code}: ${a.title}`);
    res.status(201).json(a);
  }));
router.post('/assignments/:id/submit', role('student'), validate(z.object({ content: z.string().min(3) })), wrap(async (req, res) => {
  const [a] = await q('SELECT a.*, c.teacher_id, c.code FROM assignments a JOIN courses c ON c.id=a.course_id WHERE a.id=$1', [req.params.id]);
  if (!a) throw httpErr(404, 'Assignment not found');
  await access(req.user, a.course_id);
  if (new Date(a.due_date) < new Date()) throw httpErr(400, 'The due date has passed');
  const [s] = await q(`INSERT INTO submissions(assignment_id,student_id,content) VALUES($1,$2,$3)
    ON CONFLICT (assignment_id,student_id) DO UPDATE SET content=EXCLUDED.content, submitted_at=now() RETURNING *`, [a.id, req.user.id, req.body.content]);
  notify([a.teacher_id], 'New submission', `${req.user.name} submitted "${a.title}" (${a.code})`);
  res.status(201).json(s);
}));
router.get('/assignments/:id/submissions', role('admin', 'teacher'), wrap(async (req, res) => {
  const [a] = await q('SELECT course_id FROM assignments WHERE id=$1', [req.params.id]);
  if (!a) throw httpErr(404, 'Assignment not found');
  await access(req.user, a.course_id, true);
  res.json(await q(`SELECT s.*, u.name AS student_name FROM submissions s JOIN users u ON u.id=s.student_id WHERE s.assignment_id=$1 ORDER BY s.submitted_at`, [req.params.id]));
}));
router.patch('/submissions/:id/grade', role('admin', 'teacher'),
  validate(z.object({ marks: z.coerce.number().int().min(0), feedback: z.string().optional().default('') })),
  wrap(async (req, res) => {
    const [s] = await q('SELECT s.*, a.max_marks, a.title, a.course_id FROM submissions s JOIN assignments a ON a.id=s.assignment_id WHERE s.id=$1', [req.params.id]);
    if (!s) throw httpErr(404, 'Submission not found');
    await access(req.user, s.course_id, true);
    if (req.body.marks > s.max_marks) throw httpErr(400, `Marks cannot exceed ${s.max_marks}`);
    const [u] = await q('UPDATE submissions SET marks=$1, feedback=$2 WHERE id=$3 RETURNING *', [req.body.marks, req.body.feedback, s.id]);
    notify([s.student_id], 'Assignment graded', `${s.title}: ${u.marks}/${s.max_marks}`);
    res.json(u);
  }));

/* ---------- Quizzes ---------- */
const quizSchema = z.object({
  title: z.string().min(3),
  questions: z.array(z.object({
    text: z.string().min(3), options: z.array(z.string().min(1)).min(2).max(6), correct: z.number().int().min(0),
  }).refine((x) => x.correct < x.options.length, 'Correct answer index is out of range')).min(1),
});
router.get('/courses/:id/quizzes', wrap(async (req, res) => {
  await access(req.user, req.params.id);
  const isStudent = req.user.role === 'student';
  const quizzes = await q('SELECT * FROM quizzes WHERE course_id=$1 ORDER BY id', [req.params.id]);
  for (const z_ of quizzes) {
    z_.questions = await q(`SELECT id,text,options${isStudent ? '' : ',correct'} FROM quiz_questions WHERE quiz_id=$1 ORDER BY id`, [z_.id]);
    [z_.attempt = null] = await q('SELECT score,total FROM quiz_attempts WHERE quiz_id=$1 AND student_id=$2', [z_.id, req.user.id]);
  }
  res.json(quizzes);
}));
router.post('/courses/:id/quizzes', role('admin', 'teacher'), validate(quizSchema), wrap(async (req, res) => {
  const c = await access(req.user, req.params.id, true);
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const { rows: [quiz] } = await client.query('INSERT INTO quizzes(course_id,title) VALUES($1,$2) RETURNING *', [c.id, req.body.title]);
    for (const qu of req.body.questions)
      await client.query('INSERT INTO quiz_questions(quiz_id,text,options,correct) VALUES($1,$2,$3,$4)', [quiz.id, qu.text, JSON.stringify(qu.options), qu.correct]);
    await client.query('COMMIT');
    notify(await enrolledIds(c.id), 'New quiz', `${c.code}: ${quiz.title}`);
    res.status(201).json(quiz);
  } catch (e) { await client.query('ROLLBACK'); throw e; } finally { client.release(); }
}));
router.post('/quizzes/:id/attempt', role('student'), validate(z.object({ answers: z.record(z.coerce.number().int()) })), wrap(async (req, res) => {
  const [quiz] = await q('SELECT * FROM quizzes WHERE id=$1', [req.params.id]);
  if (!quiz) throw httpErr(404, 'Quiz not found');
  await access(req.user, quiz.course_id);
  const qs = await q('SELECT id,correct FROM quiz_questions WHERE quiz_id=$1', [quiz.id]);
  const score = qs.filter((x) => req.body.answers[x.id] === x.correct).length;
  const [a] = await q('INSERT INTO quiz_attempts(quiz_id,student_id,score,total) VALUES($1,$2,$3,$4) RETURNING score,total', [quiz.id, req.user.id, score, qs.length]);
  res.status(201).json(a);
}));

/* ---------- Attendance ---------- */
router.get('/courses/:id/attendance', wrap(async (req, res) => {
  await access(req.user, req.params.id);
  if (req.user.role === 'student') {
    const rows = await q('SELECT date,status FROM attendance WHERE course_id=$1 AND student_id=$2 ORDER BY date DESC', [req.params.id, req.user.id]);
    const ok = rows.filter((r) => r.status !== 'absent').length;
    return res.json({ rows, pct: rows.length ? Math.round((100 * ok) / rows.length) : null });
  }
  const date = req.query.date || new Date().toISOString().slice(0, 10);
  const rows = await q(`SELECT u.id AS student_id, u.name, a.status FROM enrollments e JOIN users u ON u.id=e.student_id
    LEFT JOIN attendance a ON a.student_id=u.id AND a.course_id=e.course_id AND a.date=$2 WHERE e.course_id=$1 ORDER BY u.name`, [req.params.id, date]);
  const pctRows = await q(`SELECT student_id, round(100.0*count(*) FILTER (WHERE status<>'absent')/count(*))::int AS pct
    FROM attendance WHERE course_id=$1 GROUP BY student_id`, [req.params.id]);
  res.json({ rows, pct: Object.fromEntries(pctRows.map((r) => [r.student_id, r.pct])) });
}));
router.post('/courses/:id/attendance', role('admin', 'teacher'),
  validate(z.object({ date: z.string().date(), records: z.array(z.object({ student_id: z.number().int(), status: z.enum(['present', 'absent', 'late']) })).min(1) })),
  wrap(async (req, res) => {
    const c = await access(req.user, req.params.id, true);
    const valid = new Set(await enrolledIds(c.id));
    for (const r of req.body.records) {
      if (!valid.has(r.student_id)) continue;
      await q(`INSERT INTO attendance(course_id,student_id,date,status) VALUES($1,$2,$3,$4)
        ON CONFLICT (course_id,student_id,date) DO UPDATE SET status=EXCLUDED.status`, [c.id, r.student_id, req.body.date, r.status]);
    }
    notify(req.body.records.filter((r) => r.status === 'absent' && valid.has(r.student_id)).map((r) => r.student_id),
      'Marked absent', `${c.code} on ${req.body.date}`);
    res.json({ ok: true });
  }));

/* ---------- Grades ---------- */
router.get('/grades/me', role('student'), wrap(async (req, res) => {
  const assignments = await q(`SELECT c.code, c.title AS course, a.title, s.marks, a.max_marks FROM submissions s
    JOIN assignments a ON a.id=s.assignment_id JOIN courses c ON c.id=a.course_id WHERE s.student_id=$1 AND s.marks IS NOT NULL ORDER BY c.code`, [req.user.id]);
  const quizzes = await q(`SELECT c.code, c.title AS course, z.title, qa.score AS marks, qa.total AS max_marks FROM quiz_attempts qa
    JOIN quizzes z ON z.id=qa.quiz_id JOIN courses c ON c.id=z.course_id WHERE qa.student_id=$1 ORDER BY c.code`, [req.user.id]);
  res.json({ assignments, quizzes });
}));

/* ---------- Announcements, notifications, stats ---------- */
router.get('/announcements', wrap(async (req, res) =>
  res.json(await q('SELECT a.*, u.name AS author FROM announcements a JOIN users u ON u.id=a.author_id ORDER BY a.created_at DESC LIMIT 50'))));
router.post('/announcements', role('admin'), validate(z.object({ title: z.string().min(3), body: z.string().min(3) })), wrap(async (req, res) => {
  const [a] = await q('INSERT INTO announcements(title,body,author_id) VALUES($1,$2,$3) RETURNING *', [req.body.title, req.body.body, req.user.id]);
  notify((await q('SELECT id FROM users WHERE id<>$1', [req.user.id])).map((u) => u.id), 'Announcement: ' + a.title, a.body);
  res.status(201).json(a);
}));
router.delete('/announcements/:id', role('admin'), wrap(async (req, res) => {
  await q('DELETE FROM announcements WHERE id=$1', [req.params.id]);
  res.json({ ok: true });
}));
router.get('/notifications', wrap(async (req, res) =>
  res.json(await q('SELECT * FROM notifications WHERE user_id=$1 ORDER BY created_at DESC LIMIT 30', [req.user.id]))));
router.post('/notifications/read', wrap(async (req, res) => {
  await q('UPDATE notifications SET read=true WHERE user_id=$1', [req.user.id]);
  res.json({ ok: true });
}));

router.get('/stats', wrap(async (req, res) => {
  const u = req.user, n = async (sql, p) => (await q(sql, p))[0].n;
  if (u.role === 'admin') return res.json({
    Students: await n("SELECT count(*)::int n FROM users WHERE role='student'"),
    Teachers: await n("SELECT count(*)::int n FROM users WHERE role='teacher'"),
    Courses: await n('SELECT count(*)::int n FROM courses'),
    Enrollments: await n('SELECT count(*)::int n FROM enrollments'),
  });
  if (u.role === 'teacher') return res.json({
    'My courses': await n('SELECT count(*)::int n FROM courses WHERE teacher_id=$1', [u.id]),
    'Students taught': await n('SELECT count(DISTINCT e.student_id)::int n FROM enrollments e JOIN courses c ON c.id=e.course_id WHERE c.teacher_id=$1', [u.id]),
    'Awaiting grading': await n(`SELECT count(*)::int n FROM submissions s JOIN assignments a ON a.id=s.assignment_id JOIN courses c ON c.id=a.course_id
      WHERE c.teacher_id=$1 AND s.marks IS NULL`, [u.id]),
  });
  res.json({
    'Enrolled courses': await n('SELECT count(*)::int n FROM enrollments WHERE student_id=$1', [u.id]),
    'Pending assignments': await n(`SELECT count(*)::int n FROM assignments a JOIN enrollments e ON e.course_id=a.course_id AND e.student_id=$1
      WHERE a.due_date>now() AND NOT EXISTS (SELECT 1 FROM submissions s WHERE s.assignment_id=a.id AND s.student_id=$1)`, [u.id]),
    'Attendance %': (await n(`SELECT coalesce(round(100.0*count(*) FILTER (WHERE status<>'absent')/NULLIF(count(*),0)),0)::int n FROM attendance WHERE student_id=$1`, [u.id])),
  });
}));

module.exports = router;
