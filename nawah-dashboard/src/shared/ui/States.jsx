/* ===== Reusable async-state views (loading / error / empty) =====
 * Every API-backed page uses these three states. Copy the pattern:
 *   if (!authed)  return <PageNotice .../>;
 *   if (isPending) return <PageLoading/>;
 *   if (isError)   return <PageError error={error} onRetry={refetch}/>;
 */
import { Icon } from './Icon.jsx';

export function PageLoading({ label = 'جارٍ التحميل…' }) {
  return (
    <div className="page fade-in" style={{ display: 'grid', placeItems: 'center', minHeight: '60vh' }}>
      <div style={{ textAlign: 'center', color: 'var(--muted)' }}>
        <div className="nw-spin" style={{ width: 34, height: 34, margin: '0 auto 14px', borderRadius: '50%',
          border: '3px solid var(--line)', borderTopColor: 'var(--accent)' }} />
        <div style={{ fontSize: 13.5 }}>{label}</div>
      </div>
      <style>{`@keyframes nw-spin{to{transform:rotate(360deg)}}.nw-spin{animation:nw-spin .8s linear infinite}`}</style>
    </div>
  );
}

/** Renders an ApiError: shows the localized `detail` and the machine `code`, with a retry. */
export function PageError({ error, onRetry }) {
  const code = error?.code;
  const detail = error?.detail || 'تعذّر تحميل البيانات. حاول مرة أخرى.';
  return (
    <div className="page fade-in" style={{ display: 'grid', placeItems: 'center', minHeight: '60vh' }}>
      <div className="card" style={{ padding: '28px 30px', textAlign: 'center', maxWidth: 420 }}>
        <span style={{ width: 52, height: 52, borderRadius: 14, background: '#FFEBE3', color: 'var(--coral)',
          display: 'grid', placeItems: 'center', margin: '0 auto 14px' }}>
          <Icon name="bell" size={26} />
        </span>
        <h3 style={{ margin: '0 0 6px', fontSize: 16 }}>حدث خطأ</h3>
        <p style={{ margin: '0 0 4px', color: 'var(--ink-2)', fontSize: 13.5, lineHeight: 1.6 }}>{detail}</p>
        {code && <p className="mono" dir="ltr" style={{ margin: '0 0 16px', color: 'var(--muted-2)', fontSize: 11 }}>{code}</p>}
        {onRetry && (
          <button className="btn btn-primary btn-sm" onClick={() => onRetry()} style={{ margin: '8px auto 0' }}>
            <Icon name="refresh" size={15} /> إعادة المحاولة
          </button>
        )}
      </div>
    </div>
  );
}

/** Neutral notice (empty / signed-out / not-connected). */
export function PageNotice({ icon = 'bell', title, sub, action, onAction }) {
  return (
    <div className="page fade-in" style={{ display: 'grid', placeItems: 'center', minHeight: '60vh' }}>
      <div className="card" style={{ padding: '30px 32px', textAlign: 'center', maxWidth: 440 }}>
        <span style={{ width: 54, height: 54, borderRadius: 15, background: 'var(--surface-2)', color: 'var(--muted)',
          display: 'grid', placeItems: 'center', margin: '0 auto 16px' }}>
          <Icon name={icon} size={26} />
        </span>
        {title && <h3 style={{ margin: '0 0 6px', fontSize: 17 }}>{title}</h3>}
        {sub && <p style={{ margin: 0, color: 'var(--muted)', fontSize: 13.5, lineHeight: 1.6 }}>{sub}</p>}
        {action && (
          <button className="btn btn-accent btn-sm" onClick={onAction} style={{ margin: '18px auto 0' }}>{action}</button>
        )}
      </div>
    </div>
  );
}
