import { useState } from 'react';

// Reusable validated form. fields: [{name,label,type,options,required,placeholder}]
export default function Form({ fields, onSubmit, submit = 'Save', inline = false, block = false }) {
  const [v, setV] = useState({}), [err, setErr] = useState(''), [busy, setBusy] = useState(false);
  const set = (k) => (e) => setV({ ...v, [k]: e.target.value });
  const go = async (e) => {
    e.preventDefault();
    const miss = fields.find((f) => f.required !== false && !String(v[f.name] ?? '').trim());
    if (miss) return setErr(`${miss.label} is required`);
    setBusy(true);
    try { await onSubmit(v); setV({}); setErr(''); } catch (x) { setErr(x.message); } finally { setBusy(false); }
  };
  return (
    <form onSubmit={go} className={'form' + (inline ? ' inline' : '')} noValidate>
      {fields.map((f) => (
        <label key={f.name}>{f.label}
          {f.type === 'select' ? (
            <select value={v[f.name] || ''} onChange={set(f.name)}>
              <option value="">Select…</option>
              {f.options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          ) : f.type === 'textarea' ? (
            <textarea rows={3} value={v[f.name] || ''} onChange={set(f.name)} placeholder={f.placeholder} />
          ) : (
            <input type={f.type || 'text'} value={v[f.name] || ''} onChange={set(f.name)} placeholder={f.placeholder} />
          )}
        </label>
      ))}
      {err && <p className="err" role="alert">{err}</p>}
      <button className={'btn' + (block ? ' block' : '')} disabled={busy}>{busy ? 'Please wait…' : submit}</button>
    </form>
  );
}
