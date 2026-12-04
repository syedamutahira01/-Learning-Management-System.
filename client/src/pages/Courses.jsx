import { Link } from 'react-router-dom';
import { useAuth } from '../auth';
import { api, useLoad } from '../api';
import Form from '../components/Form';

export default function Courses() {
  const { user } = useAuth(), isAdmin = user.role === 'admin';
  const [courses, reload, error] = useLoad('/courses'), [sems] = useLoad('/semesters');
  const [users] = useLoad(isAdmin ? '/users' : '/semesters');
  const teachers = isAdmin ? (users || []).filter((u) => u.role === 'teacher') : [];
  const toggle = async (c) => { await api(`/courses/${c.id}/enroll`, { method: c.enrolled ? 'DELETE' : 'POST' }); reload(); };
  const remove = async (c) => { if (confirm(`Delete ${c.code}? All its data will be removed.`)) { await api(`/courses/${c.id}`, { method: 'DELETE' }); reload(); } };
  return (
    <>
      <div className="pagehead"><h2>{isAdmin ? 'Manage Courses' : 'Courses'}</h2></div>
      {error && <p className="err">{error}</p>}
      {isAdmin && (
        <section className="card"><h3>Create course</h3>
          <Form submit="Create course" fields={[
            { name: 'code', label: 'Code (e.g. CS-401)' }, { name: 'title', label: 'Title' },
            { name: 'description', label: 'Description', type: 'textarea', required: false },
            { name: 'credits', label: 'Credits (1-6)', type: 'number' },
            { name: 'teacher_id', label: 'Teacher', type: 'select', options: teachers.map((t) => ({ value: t.id, label: t.name })) },
            { name: 'semester_id', label: 'Semester', type: 'select', options: (sems || []).map((s) => ({ value: s.id, label: s.name })) },
          ]} onSubmit={async (v) => { await api('/courses', { method: 'POST', body: v }); reload(); }} />
        </section>
      )}
      <div className="grid cards">
        {courses?.map((c) => (
          <div className="card course" key={c.id}>
            <span className="code">{c.code}</span>
            <h3><Link to={`/courses/${c.id}`}>{c.title}</Link></h3>
            <p className="muted">{c.description}</p>
            <div className="meta"><span className="tag">👨‍🏫 {c.teacher_name}</span><span className="tag">{c.semester_name}</span><span className="tag">{c.credits} cr</span><span className="tag">{c.students} students</span></div>
            {user.role === 'student' && <button className={'btn' + (c.enrolled ? ' ghost' : '')} onClick={() => toggle(c)}>{c.enrolled ? 'Drop course' : 'Enroll'}</button>}
            {isAdmin && <button className="btn danger" onClick={() => remove(c)}>Delete</button>}
          </div>
        ))}
      </div>
    </>
  );
}
