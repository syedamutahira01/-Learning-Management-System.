import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth';
import Form from '../components/Form';

export default function Login() {
  const { user, login, register } = useAuth(), nav = useNavigate();
  const [mode, setMode] = useState('login'), [key, setKey] = useState(0);
  if (user) return <Navigate to="/" replace />;
  const isLogin = mode === 'login';
  const fields = [
    ...(isLogin ? [] : [{ name: 'name', label: 'Full name', placeholder: 'e.g. Ayesha Khan' }]),
    { name: 'email', label: 'Email address', type: 'email', placeholder: 'you@university.edu' },
    { name: 'password', label: 'Password', type: 'password', placeholder: isLogin ? 'Your password' : 'At least 6 characters' },
  ];
  const go = async (v) => { isLogin ? await login(v.email, v.password) : await register(v); nav('/'); };
  const switchTo = (m) => { setMode(m); setKey((k) => k + 1); };
  return (
    <div className="landing">
      <section className="showcase">
        <div className="brand"><span className="logo">U</span><div><b>UniLearn</b><small>E-Learning Portal</small></div></div>
        <div>
          <h1>Learn smarter.<br /><em>Teach better.</em><br />Manage everything in one place.</h1>
          <p className="lead">A complete digital campus: courses, assignments, quizzes, attendance and live notifications for students, teachers and administrators.</p>
          <div className="feat">
            <div>📚<b>Course Library</b><small>Materials, videos and slides</small></div>
            <div>📝<b>Assignments & Quizzes</b><small>Auto-graded with feedback</small></div>
            <div>📅<b>Attendance</b><small>Track presence in real time</small></div>
            <div>🔔<b>Live Alerts</b><small>Instant updates and grades</small></div>
          </div>
          <div className="counters"><div><b>3</b><span>Role portals</span></div><div><b>24/7</b><span>Access anywhere</span></div><div><b>100%</b><span>Secure by role</span></div></div>
        </div>
        <small style={{ color: '#8a8cc8' }}>© {new Date().getFullYear()} UniLearn. All rights reserved.</small>
      </section>
      <section className="formside">
        <div className="authcard">
          <h2>{isLogin ? 'Welcome back' : 'Create your student account'}</h2>
          <p className="muted">{isLogin ? 'Sign in as admin, teacher or student.' : 'Join now and enroll in your courses. Staff accounts are created by an administrator.'}</p>
          <div className="seg"><button className={isLogin ? 'on' : ''} onClick={() => switchTo('login')}>Sign in</button><button className={!isLogin ? 'on' : ''} onClick={() => switchTo('register')}>Register</button></div>
          <Form key={key} fields={fields} submit={isLogin ? 'Sign in' : 'Create account'} block onSubmit={go} />
        </div>
      </section>
    </div>
  );
}
