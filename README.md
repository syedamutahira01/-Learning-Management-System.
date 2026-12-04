# UniLearn – University E-Learning Portal

React + Vite · Node/Express · PostgreSQL · Socket.IO · JWT auth with role-based access control.

## Run locally
```bash
# 1. Database
createdb lms

# 2. Backend
cd server && cp .env.example .env     # edit DATABASE_URL / JWT_SECRET
npm install
npm run setup                         # creates tables + realistic sample data
npm run dev                           # http://localhost:4000
npm test                              # API/auth/RBAC tests

# 3. Frontend
cd ../client && cp .env.example .env
npm install && npm run dev            # http://localhost:5173
```

## Accounts
Everyone (admin, teachers, students) must enter their own password on the login page (no one-click login). Passwords are set in `server/db/setup.js` (`ADMIN_PASSWORD`, `TEACHER_PASSWORDS`, `STUDENT_PASSWORDS`) - edit them there, then re-run `npm run setup`.

| Role | Email | Password |
|---|---|---|
| Admin | admin@uni.edu | Uni@Admin#2026! |
| Teacher | bilal@uni.edu | Bilal#Web2026 |
| Teacher | sana@uni.edu | Sana#Data2026 |
| Teacher | imran@uni.edu | Imran#Prog2026 |
| Teacher | hira@uni.edu | Hira#OS2026 |
| Teacher | kamran@uni.edu | Kamran#Net2026 |
| Teacher | nadia@uni.edu | Nadia#AI2026 |
| Teacher | faisal@uni.edu | Faisal#Math2026 |
| Teacher | rabia@uni.edu | Rabia#Eng2026 |
| Students (60) | e.g. ali@student.uni.edu | Ali#2951 - full list in `STUDENT_CREDENTIALS.md` |

## Features by role
- **Admin:** users, semesters, courses (assign teachers), announcements, system stats.
- **Teacher:** own courses, materials, assignments, grading with feedback, quizzes (auto-graded), attendance, student lists.
- **Student:** enroll/drop, materials, submit assignments, attempt quizzes, attendance %, grades overview.
- **Real-time:** Socket.IO pushes notifications (new material/assignment/quiz, submissions, grades, absences, announcements) and stores them in PostgreSQL.

## Structure
```
server/db/schema.sql     tables, FKs, CHECK/UNIQUE constraints
server/db/setup.js       schema + seed data
server/src/routes/       auth.js, core.js (all modules)
server/src/middleware.js JWT auth, role guard, zod validation, error handler
server/src/notify.js     persist + emit notifications
client/src/components/   Layout (nav, bell, toasts), Form (reusable validated form)
client/src/pages/        Login, Dashboard, Courses, CourseDetail, Announcements, Admin, Grades
```

## Error handling
401 `Unauthorized Access` · 403 `Access is denied` · 400 validation details · 409 duplicates.

## Deployment notes
Backend: any Node host (Render/Railway) + managed PostgreSQL; set `DATABASE_URL`, `JWT_SECRET`, `CLIENT_URL`.
Frontend: `npm run build`, deploy `client/dist` (Vercel/Netlify) with `VITE_API_URL` set to the API URL.
