import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { useAuth } from '../auth';
import { api, useLoad } from '../api';
import Form from '../components/Form';

const opt = (arr) => arr.map((x) => ({ value: x, label: x }));

function Materials({ id, canEdit }) {
  const [d, load] = useLoad(`/courses/${id}/materials`);
  return (
    <>
      {canEdit && <Form submit="Add material" fields={[{ name: 'title', label: 'Title' }, { name: 'url', label: 'URL', type: 'url', placeholder: 'https://…' },
        { name: 'type', label: 'Type', type: 'select', options: opt(['pdf', 'video', 'slides', 'link']) }]}
        onSubmit={async (v) => { await api(`/courses/${id}/materials`, { method: 'POST', body: v }); load(); }} />}
      {d?.length === 0 && <p className="muted">No materials uploaded yet.</p>}
      <ul className="list">{d?.map((m) => (
        <li key={m.id}><a href={m.url} target="_blank" rel="noreferrer">{m.title}</a><span className="tag">{m.type}</span>
          {canEdit && <button className="btn danger sm" onClick={async () => { await api(`/materials/${m.id}`, { method: 'DELETE' }); load(); }}>Remove</button>}</li>
      ))}</ul>
    </>
  );
}

function Submissions({ assignment }) {
  const [rows, load] = useLoad(`/assignments/${assignment.id}/submissions`);
  if (!rows) return null;
  if (!rows.length) return <p className="muted">No submissions yet.</p>;
  return rows.map((s) => (
    <div className="sub" key={s.id}>
      <strong>{s.student_name}</strong> <small>{new Date(s.submitted_at).toLocaleString()}</small>
      <p>{s.content}</p>
      <Form inline submit={s.marks == null ? 'Grade' : 'Update'} fields={[
        { name: 'marks', label: `Marks (max ${assignment.max_marks})`, type: 'number' }, { name: 'feedback', label: 'Feedback', required: false }]}
        onSubmit={async (v) => { await api(`/submissions/${s.id}/grade`, { method: 'PATCH', body: v }); load(); }} />
      {s.marks != null && <small>Current: {s.marks}/{assignment.max_marks}{s.feedback && ` — ${s.feedback}`}</small>}
    </div>
  ));
}

function Assignments({ id, canEdit }) {
  const [d, load] = useLoad(`/courses/${id}/assignments`);
  const [open, setOpen] = useState(null);
  return (
    <>
      {canEdit && <Form submit="Create assignment" fields={[{ name: 'title', label: 'Title' }, { name: 'description', label: 'Instructions', type: 'textarea', required: false },
        { name: 'due_date', label: 'Due date', type: 'datetime-local' }, { name: 'max_marks', label: 'Max marks', type: 'number' }]}
        onSubmit={async (v) => { await api(`/courses/${id}/assignments`, { method: 'POST', body: { ...v, due_date: new Date(v.due_date).toISOString() } }); load(); }} />}
      {d?.length === 0 && <p className="muted">No assignments yet.</p>}
      {d?.map((a) => (
        <div className="card inner" key={a.id}>
          <h4>{a.title} <span className="tag">{a.max_marks} marks</span></h4>
          <p>{a.description}</p><small>Due {new Date(a.due_date).toLocaleString()}</small>
          {canEdit ? (
            <p><button className="btn ghost sm" onClick={() => setOpen(open === a.id ? null : a.id)}>{a.submission_count} submission(s)</button></p>
          ) : a.submission ? (
            <p className="ok">Submitted {new Date(a.submission.submitted_at).toLocaleString()}
              {a.submission.marks != null && <> · Grade: <b>{a.submission.marks}/{a.max_marks}</b>{a.submission.feedback && ` — ${a.submission.feedback}`}</>}</p>
          ) : null}
          {canEdit && open === a.id && <Submissions assignment={a} />}
          {!canEdit && (!a.submission || a.submission.marks == null) && new Date(a.due_date) > new Date() && (
            <Form submit={a.submission ? 'Resubmit' : 'Submit'} fields={[{ name: 'content', label: 'Your answer / link', type: 'textarea' }]}
              onSubmit={async (v) => { await api(`/assignments/${a.id}/submit`, { method: 'POST', body: v }); load(); }} />
          )}
        </div>
      ))}
    </>
  );
}

function QuizBuilder({ onCreate }) {
  const [title, setTitle] = useState(''), [qs, setQs] = useState([]), [err, setErr] = useState('');
  const addQ = (v) => {
    const options = v.options.split('|').map((s) => s.trim()).filter(Boolean), correct = Number(v.correct) - 1;
    if (options.length < 2) throw new Error('Provide at least 2 options separated by |');
    if (!(correct >= 0 && correct < options.length)) throw new Error('Correct answer must be between 1 and ' + options.length);
    setQs([...qs, { text: v.text, options, correct }]);
  };
  const save = async () => {
    try { await onCreate({ title, questions: qs }); setTitle(''); setQs([]); setErr(''); } catch (e) { setErr(e.message); }
  };
  return (
    <div className="card inner"><h4>New quiz</h4>
      <label className="form">Quiz title<input value={title} onChange={(e) => setTitle(e.target.value)} /></label>
      <Form submit="Add question" fields={[{ name: 'text', label: 'Question' }, { name: 'options', label: 'Options (A|B|C|D)' }, { name: 'correct', label: 'Correct option number', type: 'number' }]} onSubmit={addQ} />
      <ol>{qs.map((x, i) => <li key={i}>{x.text} <small>({x.options.length} options, answer #{x.correct + 1})</small></li>)}</ol>
      {err && <p className="err">{err}</p>}
      <button className="btn" disabled={!title || !qs.length} onClick={save}>Publish quiz ({qs.length} questions)</button>
    </div>
  );
}

function Attempt({ quiz, onDone }) {
  const [ans, setAns] = useState({}), [err, setErr] = useState('');
  const submit = async () => {
    if (Object.keys(ans).length < quiz.questions.length) return setErr('Please answer every question');
    try { await api(`/quizzes/${quiz.id}/attempt`, { method: 'POST', body: { answers: ans } }); onDone(); } catch (e) { setErr(e.message); }
  };
  return (
    <>
      {quiz.questions.map((x, i) => (
        <fieldset key={x.id}><legend>{i + 1}. {x.text}</legend>
          {x.options.map((o, k) => <label key={k} className="radio"><input type="radio" name={'q' + x.id} onChange={() => setAns({ ...ans, [x.id]: k })} /> {o}</label>)}
        </fieldset>
      ))}
      {err && <p className="err">{err}</p>}
      <button className="btn" onClick={submit}>Submit quiz (one attempt only)</button>
    </>
  );
}

function Quizzes({ id, canEdit }) {
  const [d, load] = useLoad(`/courses/${id}/quizzes`);
  return (
    <>
      {canEdit && <QuizBuilder onCreate={async (b) => { await api(`/courses/${id}/quizzes`, { method: 'POST', body: b }); load(); }} />}
      {d?.length === 0 && <p className="muted">No quizzes yet.</p>}
      {d?.map((z) => (
        <div className="card inner" key={z.id}><h4>{z.title} <span className="tag">{z.questions.length} questions</span></h4>
          {canEdit ? <ol>{z.questions.map((x) => <li key={x.id}>{x.text} <small>→ {x.options[x.correct]}</small></li>)}</ol>
            : z.attempt ? <p className="ok">Completed — score <b>{z.attempt.score}/{z.attempt.total}</b></p>
            : <Attempt quiz={z} onDone={load} />}
        </div>
      ))}
    </>
  );
}

function Attendance({ id, canEdit }) {
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [d, load] = useLoad(`/courses/${id}/attendance?date=${date}`);
  const [local, setLocal] = useState({}), [msg, setMsg] = useState('');
  if (!d) return null;
  if (!canEdit) return (
    <>
      <p>Your attendance: <b>{d.pct == null ? 'No records yet' : d.pct + '%'}</b></p>
      <ul className="list">{d.rows.map((r) => <li key={r.date}>{r.date.slice(0, 10)}<span className={'tag ' + r.status}>{r.status}</span></li>)}</ul>
    </>
  );
  const save = async () => {
    const records = d.rows.map((r) => ({ student_id: r.student_id, status: local[r.student_id] || r.status || 'present' }));
    await api(`/courses/${id}/attendance`, { method: 'POST', body: { date, records } });
    setMsg('Attendance saved'); setLocal({}); load();
  };
  return (
    <>
      <label className="form">Date<input type="date" value={date} onChange={(e) => { setDate(e.target.value); setLocal({}); setMsg(''); }} /></label>
      <div className="scroll"><table><thead><tr><th>Student</th><th>Status</th><th>Overall</th></tr></thead>
        <tbody>{d.rows.map((r) => (
          <tr key={r.student_id}><td>{r.name}</td>
            <td><select value={local[r.student_id] || r.status || 'present'} onChange={(e) => setLocal({ ...local, [r.student_id]: e.target.value })}>
              {['present', 'absent', 'late'].map((s) => <option key={s}>{s}</option>)}</select></td>
            <td>{d.pct[r.student_id] != null ? d.pct[r.student_id] + '%' : '—'}</td></tr>
        ))}</tbody></table></div>
      {msg && <p className="ok">{msg}</p>}
      <button className="btn" onClick={save}>Save attendance</button>
    </>
  );
}

function Students({ id }) {
  const [d] = useLoad(`/courses/${id}/students`);
  return <ul className="list">{d?.map((s) => <li key={s.id}>{s.name}<span className="tag">{s.email}</span></li>)}{d?.length === 0 && <p className="muted">No students enrolled.</p>}</ul>;
}

export default function CourseDetail() {
  const { id } = useParams(), { user } = useAuth();
  const [c, , error] = useLoad(`/courses/${id}`), [tab, setTab] = useState('Materials');
  const canEdit = user.role !== 'student';
  const tabs = ['Materials', 'Assignments', 'Quizzes', 'Attendance', ...(canEdit ? ['Students'] : [])];
  if (error) return <p className="err">{error}</p>;
  if (!c) return <p>Loading…</p>;
  const View = { Materials, Assignments, Quizzes, Attendance, Students }[tab];
  return (
    <>
      <h2>{c.code} – {c.title}</h2>
      <p className="muted">{c.description} · {c.teacher_name} · {c.semester_name}</p>
      <div className="tabs">{tabs.map((t) => <button key={t} className={t === tab ? 'on' : ''} onClick={() => setTab(t)}>{t}</button>)}</div>
      <section className="card"><View key={tab} id={id} canEdit={canEdit} /></section>
    </>
  );
}
