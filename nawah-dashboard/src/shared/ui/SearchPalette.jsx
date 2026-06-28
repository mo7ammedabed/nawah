/* ===== ⌘K command palette — global search (student domain) ===== */
import React from 'react';
import { Icon } from './Icon.jsx';
import { useSearch } from '@/shared/api';

function useDebounced(value, ms) {
  const [v, setV] = React.useState(value);
  React.useEffect(() => { const t = setTimeout(() => setV(value), ms); return () => clearTimeout(t); }, [value, ms]);
  return v;
}

export function SearchPalette({ open, setOpen, go }) {
  const [q, setQ] = React.useState('');
  const dq = useDebounced(q.trim(), 250);
  const res = useSearch(dq);
  const inputRef = React.useRef();

  React.useEffect(() => {
    const onKey = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setOpen(true); }
      else if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [setOpen]);

  React.useEffect(() => { if (open) setTimeout(() => inputRef.current?.focus(), 40); else setQ(''); }, [open]);

  if (!open) return null;
  const data = res.data;
  const pick = (fn) => { setOpen(false); fn(); };

  const groups = data ? [
    { key: 'paths', label: 'مسارات', items: data.paths || [], map: (p) => ({ icon: 'layers', title: p.title, sub: p.languageCode, onClick: () => go('paths', { slug: p.slug }) }) },
    { key: 'challenges', label: 'تحديات', items: data.challenges || [], map: (c) => ({ icon: 'code', title: c.title, sub: c.tag, onClick: () => go('lesson', { challengeId: c.id }) }) },
    { key: 'posts', label: 'المجتمع', items: data.posts || [], map: (p) => ({ icon: 'message', title: p.title, sub: p.authorName, onClick: () => go('community') }) },
    { key: 'users', label: 'أعضاء', items: data.users || [], map: (u) => ({ icon: 'user', title: u.name, sub: u.handle ? `@${u.handle}` : '', onClick: () => go('community') }) },
  ].filter((g) => g.items.length) : [];

  return (
    <div onClick={() => setOpen(false)} style={{ position: 'fixed', inset: 0, zIndex: 400, background: 'rgba(20,20,27,.42)', backdropFilter: 'blur(2px)', display: 'flex', justifyContent: 'center', alignItems: 'flex-start', padding: '12vh 20px 20px' }}>
      <div onClick={(e) => e.stopPropagation()} className="card fade-in" role="dialog" aria-modal="true" aria-label="بحث" style={{ width: '100%', maxWidth: 560, boxShadow: 'var(--sh-pop)', overflow: 'hidden' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 11, padding: '14px 18px', borderBottom: '1px solid var(--line)' }}>
          <Icon name="search" size={20} style={{ color: 'var(--muted)' }} />
          <input ref={inputRef} value={q} onChange={(e) => setQ(e.target.value)} placeholder="ابحث عن مسار، تحدٍّ، أو عضو…" style={{ flex: 1, border: 'none', outline: 'none', fontSize: 15, background: 'none', fontFamily: 'var(--ui)' }} />
          <span className="k" style={{ fontFamily: 'var(--mono)', fontSize: 10, border: '1px solid var(--line-strong)', borderRadius: 5, padding: '2px 6px', color: 'var(--muted)' }}>ESC</span>
        </div>
        <div style={{ maxHeight: '52vh', overflowY: 'auto', padding: 8 }}>
          {dq.length < 2 ? <Hint text="اكتب حرفين على الأقل للبحث…" />
            : res.isFetching && !data ? <Hint text="جارٍ البحث…" />
            : res.isError ? <Hint text="تعذّر البحث" />
            : groups.length === 0 ? <Hint text="لا نتائج مطابقة" />
            : groups.map((g) => (
              <div key={g.key} style={{ marginBottom: 6 }}>
                <div className="eyebrow" style={{ padding: '8px 10px 4px' }}>{g.label}</div>
                {g.items.slice(0, 5).map((it, i) => {
                  const r = g.map(it);
                  return (
                    <button key={i} onClick={() => pick(r.onClick)} style={{ width: '100%', display: 'flex', alignItems: 'center', gap: 11, padding: '9px 10px', borderRadius: 9, textAlign: 'start', cursor: 'pointer', background: 'none' }}
                      onMouseEnter={(e) => e.currentTarget.style.background = 'var(--surface-2)'} onMouseLeave={(e) => e.currentTarget.style.background = 'none'}>
                      <span style={{ width: 30, height: 30, borderRadius: 8, background: 'var(--surface-2)', display: 'grid', placeItems: 'center', color: 'var(--ink-2)', flex: 'none' }}><Icon name={r.icon} size={16} /></span>
                      <span style={{ flex: 1, minWidth: 0 }}>
                        <span style={{ display: 'block', fontSize: 13.5, fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{r.title}</span>
                        {r.sub && <span style={{ fontSize: 11.5, color: 'var(--muted)' }}>{r.sub}</span>}
                      </span>
                      <Icon name="arrowL" size={14} style={{ color: 'var(--muted-2)' }} />
                    </button>
                  );
                })}
              </div>
            ))}
        </div>
      </div>
    </div>
  );
}

function Hint({ text }) {
  return <div style={{ padding: 28, textAlign: 'center', color: 'var(--muted)', fontSize: 13.5 }}>{text}</div>;
}
