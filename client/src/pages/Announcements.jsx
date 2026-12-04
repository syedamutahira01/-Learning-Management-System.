import { useAuth } from '../auth';
import { api, useLoad } from '../api';
import Form from '../components/Form';

export default function Announcements() {
  const { user } = useAuth(), [list, reload] = useLoad('/announcements');
  return (
    <>
      <h2>Announcements</h2>
      {user.role === 'admin' && (
        <section className="card"><h3>Post announcement</h3>
          <Form submit="Publish" fields={[{ name: 'title', label: 'Title' }, { name: 'body', label: 'Message', type: 'textarea' }]}
            onSubmit={async (v) => { await api('/announcements', { method: 'POST', body: v }); reload(); }} />
        </section>
      )}
      {list?.map((a) => (
        <article className="card" key={a.id}>
          <h3>{a.title}</h3><p>{a.body}</p>
          <small className="muted">{a.author} · {new Date(a.created_at).toLocaleString()}</small>
          {user.role === 'admin' && <button className="btn danger" onClick={async () => { await api(`/announcements/${a.id}`, { method: 'DELETE' }); reload(); }}>Delete</button>}
        </article>
      ))}
    </>
  );
}
