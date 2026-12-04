import { useLoad } from '../api';

const pct = (m, t) => Math.round((100 * m) / t);
function Table({ rows }) {
  if (!rows?.length) return <p className="muted">No graded items yet.</p>;
  return <div className="scroll"><table><thead><tr><th>Course</th><th>Item</th><th>Score</th><th>%</th></tr></thead>
    <tbody>{rows.map((r, i) => <tr key={i}><td>{r.code}</td><td>{r.title}</td><td>{r.marks}/{r.max_marks}</td><td>{pct(r.marks, r.max_marks)}%</td></tr>)}</tbody></table></div>;
}
export default function Grades() {
  const [g] = useLoad('/grades/me');
  const all = g ? [...g.assignments, ...g.quizzes] : [];
  const overall = all.length ? Math.round(all.reduce((s, r) => s + pct(r.marks, r.max_marks), 0) / all.length) : null;
  return (
    <>
      <h2>My Grades</h2>
      <div className="card stat"><b>{overall === null ? '—' : overall + '%'}</b><span>Overall average</span></div>
      <section className="card"><h3>Assignments</h3><Table rows={g?.assignments} /></section>
      <section className="card"><h3>Quizzes</h3><Table rows={g?.quizzes} /></section>
    </>
  );
}
