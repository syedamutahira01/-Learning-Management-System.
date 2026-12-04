import { Link } from 'react-router-dom';
import { useAuth } from '../auth';
import { useLoad } from '../api';

const ICON = { Students: '🎓', Teachers: '👨‍🏫', Courses: '📚', Enrollments: '✅', 'My courses': '📚', 'Students taught': '🎓', 'Awaiting grading': '📝', 'Enrolled courses': '📚', 'Pending assignments': '⏳', 'Attendance %': '📅' };
const TEXT = { admin: 'Here is an overview of your institution today.', teacher: 'Review your classes and pending grading.', student: 'Continue learning where you left off.' };

export default function Dashboard() {
  const { user } = useAuth();
  const [stats] = useLoad('/stats'), [ann] = useLoad('/announcements'), [courses] = useLoad('/courses');
  const mine = user.role === 'student' ? courses?.filter((c) => c.enrolled) : courses;
  const hour = new Date().getHours(), greet = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
  return (
    <>
      <section className="card hero">
        <div><h2>{greet}, {user.name.split(' ').slice(-2)[0]} 👋</h2><p>{TEXT[user.role]}</p></div>
        <Link className="btn" style={{ background: '#ff7a59', color: '#1e1b4b' }} to={user.role === 'admin' ? '/admin' : '/courses'}>{user.role === 'admin' ? 'Manage users' : 'Browse courses'}</Link>
      </section>
      <div className="grid stats" style={{ marginBottom: 18 }}>
        {stats && Object.entries(stats).map(([k, v]) => <div className="card stat" key={k}><i>{ICON[k] || '📊'}</i><div><b>{v}{k.includes('%') ? '%' : ''}</b><span>{k.replace(' %', '')}</span></div></div>)}
      </div>
      <div className="grid two">
        <section className="card"><h3>{user.role === 'admin' ? 'All courses' : 'My courses'}</h3>
          {mine?.length === 0 && <p className="muted">Nothing here yet. <Link to="/courses">Browse courses</Link></p>}
          <ul className="list">{mine?.slice(0, 6).map((c) => <li key={c.id}><Link to={`/courses/${c.id}`}><strong>{c.code}</strong> – {c.title}</Link><span className="tag">{c.teacher_name}</span></li>)}</ul>
        </section>
        <section className="card"><h3>Latest announcements</h3>
          <ul className="list">{ann?.slice(0, 4).map((a) => <li key={a.id}><div><strong>{a.title}</strong><br /><small className="muted">{a.body}</small></div></li>)}</ul>
        </section>
      </div>
    </>
  );
}
