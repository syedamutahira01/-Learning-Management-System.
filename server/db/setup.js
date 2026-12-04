require('dotenv').config();
const fs = require('fs'), path = require('path'), bcrypt = require('bcryptjs');
const pool = require('../src/db');

// ---- Passwords (every user has their own; change after first login in production) ----
const ADMIN_PASSWORD = 'Uni@Admin#2026!';
const TEACHER_PASSWORDS = {
  bilal: 'Bilal#Web2026', sana: 'Sana#Data2026', imran: 'Imran#Prog2026', hira: 'Hira#OS2026',
  kamran: 'Kamran#Net2026', nadia: 'Nadia#AI2026', faisal: 'Faisal#Math2026', rabia: 'Rabia#Eng2026',
};
const STUDENT_PASSWORDS = {
  ali: 'Ali#2951',
  fatima: 'Fatima#6234',
  hamza: 'Hamza#9233',
  zainab: 'Zainab#9385',
  usman: 'Usman#2681',
  ayesha: 'Ayesha#4658',
  hassan: 'Hassan#7891',
  maryam: 'Maryam#9975',
  bilawal: 'Bilawal#9042',
  sara: 'Sara#8226',
  omar: 'Omar#4931',
  iqra: 'Iqra#1041',
  danish: 'Danish#2322',
  mahnoor: 'Mahnoor#2814',
  saad: 'Saad#5706',
  laiba: 'Laiba#2606',
  talha: 'Talha#8367',
  hina: 'Hina#1188',
  faizan: 'Faizan#9032',
  noor: 'Noor#6148',
  rehan: 'Rehan#4444',
  sidra: 'Sidra#7508',
  arslan: 'Arslan#5120',
  komal: 'Komal#6696',
  junaid: 'Junaid#6843',
  amna: 'Amna#7166',
  waqas: 'Waqas#9414',
  rimsha: 'Rimsha#2250',
  shayan: 'Shayan#6577',
  dua: 'Dua#2469',
  adeel: 'Adeel#5140',
  kiran: 'Kiran#6339',
  zeeshan: 'Zeeshan#4232',
  bushra: 'Bushra#4940',
  moiz: 'Moiz#4164',
  anum: 'Anum#2885',
  rizwan: 'Rizwan#5789',
  samina: 'Samina#8802',
  daniyal: 'Daniyal#4896',
  eman: 'Eman#3383',
  fahad: 'Fahad#9202',
  areeba: 'Areeba#1039',
  taha: 'Taha#5586',
  nimra: 'Nimra#1464',
  yasir: 'Yasir#9145',
  mehwish: 'Mehwish#3829',
  shahzaib: 'Shahzaib#4133',
  alina: 'Alina#9311',
  osama: 'Osama#7366',
  sumaiya: 'Sumaiya#3996',
  haris: 'Haris#6431',
  tooba: 'Tooba#6267',
  ibrahim: 'Ibrahim#2921',
  khadija: 'Khadija#2428',
  salman: 'Salman#5265',
  aiman: 'Aiman#9748',
  owais: 'Owais#8694',
  zara: 'Zara#4358',
  ammar: 'Ammar#4696',
  hafsa: 'Hafsa#4140',
};

(async () => {
  await pool.query(fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8'));
  const h = (p) => bcrypt.hashSync(p, 10);
  const ins = async (sql, p) => (await pool.query(sql + ' RETURNING id', p)).rows[0].id;
  const U = 'INSERT INTO users(name,email,password_hash,role) VALUES($1,$2,$3,$4)';

  // ---- Admin ----
  const admin = await ins(U, ['Arooba Tariq', 'admin@uni.edu', h(ADMIN_PASSWORD), 'admin']);

  // ---- Teachers (email = first name @uni.edu) ----
  const teacherNames = ['Prof. Bilal Ahmed', 'Prof. Sana Iqbal', 'Dr. Imran Qureshi', 'Dr. Hira Siddiqui', 'Prof. Kamran Javed', 'Dr. Nadia Farooq', 'Prof. Faisal Mehmood', 'Dr. Rabia Aslam'];
  const T = [];
  for (const n of teacherNames) { const first = n.replace(/^(Prof|Dr)\.\s+/, '').split(' ')[0].toLowerCase(); T.push(await ins(U, [n, first + '@uni.edu', h(TEACHER_PASSWORDS[first]), 'teacher'])); }

  // ---- Students (email = first name @student.uni.edu) ----
  const studentNames = ['Ali Khan', 'Fatima Noor', 'Hamza Sheikh', 'Zainab Malik', 'Usman Tariq', 'Ayesha Siddique', 'Hassan Raza', 'Maryam Aslam',
    'Bilawal Shah', 'Sara Hussain', 'Omar Farooq', 'Iqra Javed', 'Danish Memon', 'Mahnoor Baloch', 'Saad Ansari', 'Laiba Chaudhry',
    'Talha Mirza', 'Hina Abbasi', 'Faizan Soomro', 'Noor Fatima', 'Rehan Qazi', 'Sidra Naveed', 'Arslan Butt', 'Komal Rajput',
    'Junaid Lashari', 'Amna Bhatti', 'Waqas Leghari', 'Rimsha Khoso', 'Shayan Dahri', 'Dua Zehra',
    'Adeel Rauf', 'Kiran Zahid', 'Zeeshan Haider', 'Bushra Anwar', 'Moiz Ansari', 'Anum Tahir', 'Rizwan Gul', 'Samina Yousuf', 'Daniyal Hashmi', 'Eman Sheikh', 'Fahad Mustafa', 'Areeba Khan', 'Taha Siddiqui', 'Nimra Saleem', 'Yasir Hameed', 'Mehwish Ali', 'Shahzaib Memon', 'Alina Rehman', 'Osama Baig', 'Sumaiya Qureshi', 'Haris Lodhi', 'Tooba Kamal', 'Ibrahim Zafar', 'Khadija Nasir', 'Salman Pervez', 'Aiman Rizvi', 'Owais Khattak', 'Zara Mansoor', 'Ammar Yaseen', 'Hafsa Bukhari'];
  const S = [];
  for (const n of studentNames) { const first = n.split(' ')[0].toLowerCase(); S.push(await ins(U, [n, first + '@student.uni.edu', h(STUDENT_PASSWORDS[first]), 'student'])); }

  // ---- Semesters ----
  const sem = await ins('INSERT INTO semesters(name,start_date,end_date) VALUES($1,$2,$3)', ['Fall 2026', '2026-09-01', '2027-01-15']);
  await pool.query('INSERT INTO semesters(name,start_date,end_date) VALUES($1,$2,$3)', ['Spring 2027', '2027-02-01', '2027-06-15']);

  // ---- Courses: [code, title, description, credits, teacher index] ----
  const courseList = [
    ['CS-301', 'Web Engineering', 'Modern full-stack web development with React, Node and PostgreSQL.', 3, 0],
    ['CS-210', 'Database Systems', 'Relational modelling, SQL, normalization and transactions.', 3, 1],
    ['CS-120', 'Data Structures', 'Lists, trees, graphs and complexity analysis.', 4, 0],
    ['CS-101', 'Programming Fundamentals', 'Problem solving and programming basics using Python.', 4, 2],
    ['CS-220', 'Object Oriented Programming', 'Classes, inheritance, polymorphism and design principles.', 3, 2],
    ['CS-330', 'Operating Systems', 'Processes, threads, scheduling, memory and file systems.', 3, 3],
    ['CS-340', 'Computer Networks', 'Network layers, protocols, routing and security basics.', 3, 4],
    ['CS-410', 'Artificial Intelligence', 'Search, knowledge representation and machine learning foundations.', 3, 5],
    ['CS-420', 'Software Engineering', 'Requirements, design patterns, testing and agile delivery.', 3, 3],
    ['MT-101', 'Calculus & Analytical Geometry', 'Limits, derivatives, integration and applications.', 3, 6],
    ['MT-205', 'Linear Algebra', 'Vectors, matrices, eigenvalues and transformations.', 3, 6],
    ['HU-110', 'English Composition', 'Academic reading, writing and presentation skills.', 2, 7],
    ['BA-201', 'Principles of Management', 'Planning, organizing, leading and controlling in organizations.', 3, 7],
    ['CS-450', 'Cyber Security', 'Threat models, cryptography and secure application development.', 3, 4],
  ];
  const C = 'INSERT INTO courses(code,title,description,credits,teacher_id,semester_id) VALUES($1,$2,$3,$4,$5,$6)';
  const courses = [];
  for (const [code, title, desc, cr, t] of courseList) courses.push(await ins(C, [code, title, desc, cr, T[t], sem]));

  // ---- Enrollments: each student takes 4-5 courses (deterministic spread) ----
  const enroll = new Set();
  S.forEach((s, i) => {
    const n = 4 + (i % 2);
    for (let k = 0; k < n; k++) enroll.add(`${courses[(i * 3 + k * 2 + (i % 3)) % courses.length]}:${s}`);
  });
  for (const s of S.slice(0, 5)) enroll.add(`${courses[0]}:${s}`); // keep the original demo class populated
  for (const e of enroll) { const [c, s] = e.split(':'); await pool.query('INSERT INTO enrollments(course_id,student_id) VALUES($1,$2)', [c, s]); }

  // ---- Materials, assignments, quizzes for every course ----
  const M = 'INSERT INTO materials(course_id,title,url,type) VALUES($1,$2,$3,$4)';
  const A = 'INSERT INTO assignments(course_id,title,description,due_date,max_marks) VALUES($1,$2,$3,$4,$5)';
  const assignmentIds = [];
  for (const [i, c] of courses.entries()) {
    const [code, title] = courseList[i];
    await pool.query(M, [c, `${title} – Course Outline`, 'https://example.com/outline', 'pdf']);
    await pool.query(M, [c, `${title} – Lecture 1 Slides`, 'https://example.com/slides', 'slides']);
    await pool.query(M, [c, `${title} – Introductory Video`, 'https://www.youtube.com/', 'video']);
    assignmentIds.push([c, await ins(A, [c, `${code} Assignment 1`, `First graded assignment for ${title}. Submit a link or written answer.`, '2026-11-20T23:59:00Z', 50])]);
    await ins(A, [c, `${code} Project Proposal`, `Submit a one-page proposal for your ${title} project.`, '2026-12-10T23:59:00Z', 100]);
  }
  await pool.query(M, [courses[0], 'Week 1 – HTTP & REST (MDN)', 'https://developer.mozilla.org/en-US/docs/Web/HTTP', 'link']);
  await pool.query(M, [courses[0], 'React Fundamentals', 'https://react.dev/learn', 'link']);

  // graded submissions for ~half of enrolled students on Assignment 1
  const feedback = ['Clean structure, add more validation.', 'Good work, well explained.', 'Solid effort. Review the edge cases.', 'Excellent submission!', 'Needs more detail in the conclusion.'];
  let n = 0;
  for (const [c, a] of assignmentIds)
    for (const e of enroll) {
      const [ec, es] = e.split(':');
      if (+ec !== c || n++ % 2) continue;
      await pool.query('INSERT INTO submissions(assignment_id,student_id,content,marks,feedback) VALUES($1,$2,$3,$4,$5)',
        [a, es, 'https://github.com/student/assignment-1', 30 + (n * 7) % 21, feedback[n % feedback.length]]);
    }

  // quizzes (3 questions each, generic but relevant)
  const Q = 'INSERT INTO quiz_questions(quiz_id,text,options,correct) VALUES($1,$2,$3,$4)';
  const web = await ins('INSERT INTO quizzes(course_id,title) VALUES($1,$2)', [courses[0], 'Quiz 1 – HTTP Basics']);
  await pool.query(Q, [web, 'Which HTTP method is idempotent and replaces a resource?', JSON.stringify(['POST', 'PUT', 'PATCH', 'CONNECT']), 1]);
  await pool.query(Q, [web, 'Which status code means Unauthorized?', JSON.stringify(['200', '301', '401', '500']), 2]);
  await pool.query(Q, [web, 'Which hook stores component state in React?', JSON.stringify(['useRef', 'useState', 'useMemo', 'useId']), 1]);
  const db = await ins('INSERT INTO quizzes(course_id,title) VALUES($1,$2)', [courses[1], 'Quiz 1 – SQL Fundamentals']);
  await pool.query(Q, [db, 'Which SQL clause filters rows after grouping?', JSON.stringify(['WHERE', 'HAVING', 'ORDER BY', 'LIMIT']), 1]);
  await pool.query(Q, [db, 'Which key uniquely identifies a row?', JSON.stringify(['Foreign key', 'Primary key', 'Candidate index', 'Composite view']), 1]);
  await pool.query(Q, [db, 'Which command removes a table entirely?', JSON.stringify(['DELETE', 'TRUNCATE', 'DROP', 'REMOVE']), 2]);
  const ds = await ins('INSERT INTO quizzes(course_id,title) VALUES($1,$2)', [courses[2], 'Quiz 1 – Complexity']);
  await pool.query(Q, [ds, 'Binary search runs in which time complexity?', JSON.stringify(['O(n)', 'O(log n)', 'O(n log n)', 'O(1)']), 1]);
  await pool.query(Q, [ds, 'Which structure is LIFO?', JSON.stringify(['Queue', 'Stack', 'Heap', 'Graph']), 1]);

  // attendance for the first three courses across several dates
  for (const c of courses.slice(0, 3))
    for (const d of ['2026-10-20', '2026-10-22', '2026-10-27'])
      for (const e of enroll) {
        const [ec, es] = e.split(':');
        if (+ec === c) await pool.query('INSERT INTO attendance VALUES($1,$2,$3,$4)', [c, es, d, (+es + d.length + c) % 5 === 0 ? 'absent' : (+es % 7 === 0 ? 'late' : 'present')]);
      }

  // announcements
  const AN = 'INSERT INTO announcements(title,body,author_id) VALUES($1,$2,$3)';
  await pool.query(AN, ['Midterm Schedule Released', 'Midterm exams begin on 10 November. Check your course pages for details.', admin]);
  await pool.query(AN, ['Welcome to UniLearn', 'Your new e-learning portal is live. Enroll in courses, submit assignments and track your grades here.', admin]);
  await pool.query(AN, ['Library Extended Hours', 'The library will stay open until 10 PM during the exam period.', admin]);

  console.log(`Database ready: ${T.length} teachers, ${S.length} students, ${courses.length} courses.
Admin: admin@uni.edu (password set in db/setup.js)
Teachers: first name @uni.edu, each with an individual password (see README)
Students: first name @student.uni.edu, each with an individual password (see README)`);
  await pool.end();
})().catch((e) => { console.error(e); process.exit(1); });
