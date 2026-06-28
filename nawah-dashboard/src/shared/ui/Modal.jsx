/* ===== Generic modal (for forms) ===== */
import React from 'react';
import { Icon } from './Icon.jsx';

export function Modal({ open, onClose, title, children, footer, width = 460 }) {
  React.useEffect(() => {
    if (!open) return;
    const onKey = (e) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div onClick={onClose} style={{ position: 'fixed', inset: 0, zIndex: 320, background: 'rgba(20,20,27,.42)', backdropFilter: 'blur(2px)', display: 'grid', placeItems: 'center', padding: 20, overflowY: 'auto' }}>
      <div onClick={(e) => e.stopPropagation()} className="card fade-in" role="dialog" aria-modal="true" aria-label={title} style={{ width: '100%', maxWidth: width, boxShadow: 'var(--sh-pop)', margin: 'auto' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '16px 22px', borderBottom: '1px solid var(--line)' }}>
          <h3 style={{ margin: 0, fontSize: 16.5, fontWeight: 700 }}>{title}</h3>
          <button className="icon-btn" style={{ width: 32, height: 32 }} onClick={onClose} aria-label="إغلاق"><Icon name="plus" size={18} style={{ transform: 'rotate(45deg)' }} /></button>
        </div>
        <div style={{ padding: '20px 22px' }}>{children}</div>
        {footer && <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', padding: '14px 22px', borderTop: '1px solid var(--line)' }}>{footer}</div>}
      </div>
    </div>
  );
}

/** Labeled field wrapper + a shared input style for modal forms. */
export const fieldInput = { height: 40, width: '100%', border: '1px solid var(--line-strong)', borderRadius: 10, padding: '0 12px', fontSize: 13.5, outline: 'none', background: 'var(--surface)', fontFamily: 'var(--ui)' };
export function MField({ label, children }) {
  return (
    <label style={{ display: 'block', marginBottom: 14 }}>
      <span style={{ display: 'block', fontSize: 12, fontWeight: 600, color: 'var(--ink-2)', marginBottom: 6 }}>{label}</span>
      {children}
    </label>
  );
}
