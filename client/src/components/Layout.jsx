import { useEffect, useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { io } from 'socket.io-client';
import { useAuth } from '../auth';
import { api, API } from '../api';

export default function Layout() {
  const { user, logout } = useAuth(), nav = useNavigate();
  const [open, setOpen] = useState(false), [bell, setBell] = useState(false);
  const [notes, setNotes] = useState([]), [toast, setToast] = useState(null);

  useEffect(() => {
    api('/notifications').then(setNotes).catch(() => {});
    const socket = io(API, { auth: { token: localStorage.getItem('token') } });
    socket.on('notification', (n) => { setNotes((x) => [n, ...x]); setToast(n); setTimeout(() => setToast(null), 4000); });
    return () => socket.disconnect();
  }, []);

  const unread = notes.filter((n) => !n.read).length, isAdmin = user.role === 'admin';
  const main = [['/', '🏠', 'Dashboard'], ['/courses', '📚', isAdmin ? 'Manage Courses' : 'Courses'], ['/announcements', '📢', 'Announcements'],
    ...(user.role === 'student' ? [['/grades', '🎓', 'My Grades']] : [])];
  const admin = [['/admin', '👥', 'Users & Semesters']];
  const markRead = async () => { setBell(!bell); if (!bell && unread) { await api('/notifications/read', { method: 'POST' }); setNotes(notes.map((n) => ({ ...n, read: true }))); } };
  const Item = ([to, ic, label]) => <NavLink key={to} to={to} end={to === '/'}><span>{ic}</span>{label}</NavLink>;

  return (
    <div className="shell">
      <aside className={'side' + (open ? ' open' : '')}>
        <div className="brand"><span className="logo">U</span><div><b>UniLearn</b><small>{isAdmin ? 'Admin Console' : user.role + ' Portal'}</small></div></div>
        <nav onClick={() => setOpen(false)}>
          <div className="sec">Main</div>{main.map(Item)}
          {isAdmin && <><div className="sec">Administration</div>{admin.map(Item)}</>}
        </nav>
        <div className="foot">UniLearn v1.0 · Secure LMS</div>
      </aside>
      <div className="main">
        <header className="top">
          <button className="menu" aria-label="Menu" onClick={() => setOpen(!open)}>☰</button>
          <span className="grow" />
          <div className="bellwrap">
            <button className="bell" onClick={markRead} aria-label="Notifications">🔔{unread > 0 && <b>{unread}</b>}</button>
            {bell && <div className="dropdown">
              {notes.length === 0 && <p className="muted">No notifications</p>}
              {notes.map((n) => <div key={n.id} className="note"><strong>{n.title}</strong><small>{n.body}</small></div>)}
            </div>}
          </div>
          <div className="me"><span className="avatar">{user.name.replace(/^(Dr|Prof)\.?\s+/i, '')[0]}</span><div>{user.name}<br /><small>{user.role}</small></div></div>
          <button className="btn ghost sm" onClick={() => { logout(); nav('/login'); }}>Logout</button>
        </header>
        <main className="content"><Outlet /></main>
      </div>
      {toast && <div className="toast"><strong>{toast.title}</strong><br />{toast.body}</div>}
    </div>
  );
}
