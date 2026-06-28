/* ===== Routing helpers: breadcrumbs + document title ===== */
import React from 'react';

/** Sets <title> from the active section. */
export function usePageTitle(title) {
  React.useEffect(() => {
    document.title = title ? `${title} · نواة` : 'نواة';
  }, [title]);
}

/** Move focus to the main region when the route changes (screen-reader announce). */
export function useRouteFocus(ref, key) {
  React.useEffect(() => { ref.current?.focus?.(); }, [ref, key]);
}

/** Slim breadcrumb bar under the topbar. */
export function Breadcrumbs({ items }) {
  return (
    <nav aria-label="breadcrumb" className="mono" style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 11.5, color: 'var(--muted)', padding: '0 28px', height: 34, borderBottom: '1px solid var(--line)', background: 'var(--surface)' }}>
      {items.filter(Boolean).map((it, i, arr) => (
        <React.Fragment key={i}>
          {i > 0 && <span style={{ color: 'var(--muted-2)' }}>/</span>}
          <span style={{ color: i === arr.length - 1 ? 'var(--ink-2)' : 'var(--muted)', fontWeight: i === arr.length - 1 ? 600 : 400 }}>{it}</span>
        </React.Fragment>
      ))}
    </nav>
  );
}
