import { api, useLoad } from '../api';
import { useAuth } from '../auth';
import Form from '../components/Form';

export default function Admin() {
  const { user } = useAuth();
  const [users, reloadU] = useLoad('/users'), [sems, reloadS] = useLoad('/semesters');
  const roles = ['student', 'teacher', 'admin'].map((r) => ({ value: r, label: r }));
  return (
    <>
      <div className="pagehead"><h2>Users & Semesters</h2><span className="tag">{users?.length ?? 0} registered users</span></div>
      <div className="grid two">
        <section className="card"><h3>Add user</h3>
          <Form submit="Create user" fields={[
            { name: 'name', label: 'Full name' }, { name: 'email', label: 'Email', type: 'email' },
            { name: 'password', label: 'Temporary password', type: 'password' }, { name: 'role', label: 'Role', type: 'select', options: roles },
          ]} onSubmit={async (v) => { await api('/users', { method: 'POST', body: v }); reloadU(); }} />
        </section>
        <section className="card"><h3>Add semester</h3>
          <Form submit="Create semester" fields={[
            { name: 'name', label: 'Name (e.g. Spring 2027)' }, { name: 'start_date', label: 'Start date', type: 'date' }, { name: 'end_date', label: 'End date', type: 'date' },
          ]} onSubmit={async (v) => { await api('/semesters', { method: 'POST', body: v }); reloadS(); }} />
          <ul className="list">{sems?.map((s) => <li key={s.id}>{s.name}<span className="tag">{s.start_date.slice(0, 10)} → {s.end_date.slice(0, 10)}</span></li>)}</ul>
        </section>
      </div>
      <section className="card"><h3>All users</h3>
        <div className="scroll"><table>
          <thead><tr><th>Name</th><th>Email</th><th>Role</th><th /></tr></thead>
          <tbody>{users?.map((u) => (
            <tr key={u.id}><td>{u.name}</td><td>{u.email}</td><td><em className={'role ' + u.role}>{u.role}</em></td>
              <td>{u.id !== user.id && <button className="btn danger sm" onClick={async () => { if (confirm(`Delete ${u.name}?`)) { await api(`/users/${u.id}`, { method: 'DELETE' }); reloadU(); } }}>Delete</button>}</td></tr>
          ))}</tbody>
        </table></div>
      </section>
    </>
  );
}
