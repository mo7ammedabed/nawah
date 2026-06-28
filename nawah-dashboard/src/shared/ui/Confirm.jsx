/* ===== Reusable confirm / prompt dialog =====
 * const confirm = useConfirm();
 * if (await confirm({ title, message, confirmText, danger })) { … }            // yes/no → boolean
 * const note = await confirm({ title, withInput:true, placeholder });          // input → string|null
 */
import React from 'react';

const Ctx = React.createContext(() => Promise.resolve(false));
export const useConfirm = () => React.useContext(Ctx);

export function ConfirmProvider({ children }) {
  const [state, setState] = React.useState(null);
  const [input, setInput] = React.useState('');

  const confirm = React.useCallback(
    (opts) => new Promise((resolve) => { setInput(opts.defaultValue || ''); setState({ ...opts, resolve }); }),
    [],
  );
  const close = (result) => { state?.resolve(result); setState(null); setInput(''); };
  const cancelValue = state?.withInput ? null : false;
  const confirmValue = state?.withInput ? input.trim() : true;
  const canConfirm = !state?.withInput || input.trim().length > 0;

  return (
    <Ctx.Provider value={confirm}>
      {children}
      {state && (
        <div onClick={() => close(cancelValue)} style={{ position: 'fixed', inset: 0, zIndex: 300, background: 'rgba(20,20,27,.42)', backdropFilter: 'blur(2px)', display: 'grid', placeItems: 'center', padding: 20 }}>
          <div onClick={(e) => e.stopPropagation()} className="card fade-in" role="dialog" aria-modal="true" style={{ width: '100%', maxWidth: 420, padding: '24px 26px', boxShadow: 'var(--sh-pop)' }}>
            <h3 style={{ margin: '0 0 8px', fontSize: 17, fontWeight: 700 }}>{state.title}</h3>
            {state.message && <p style={{ margin: '0 0 4px', color: 'var(--muted)', fontSize: 13.5, lineHeight: 1.6 }}>{state.message}</p>}
            {state.withInput && (
              <textarea autoFocus value={input} onChange={(e) => setInput(e.target.value)} placeholder={state.placeholder || ''}
                onKeyDown={(e) => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey) && canConfirm) close(confirmValue); }}
                style={{ width: '100%', minHeight: 84, marginTop: 12, border: '1px solid var(--line-strong)', borderRadius: 12, padding: '11px 13px', fontSize: 13.5, outline: 'none', resize: 'vertical', fontFamily: 'var(--ui)' }} />
            )}
            <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', marginTop: 18 }}>
              <button className="btn btn-ghost btn-sm" onClick={() => close(cancelValue)}>إلغاء</button>
              <button className="btn btn-sm" disabled={!canConfirm}
                style={state.danger ? { background: 'var(--coral)', color: '#fff' } : { background: 'var(--accent)', color: '#fff' }}
                onClick={() => close(confirmValue)}>{state.confirmText || 'تأكيد'}</button>
            </div>
          </div>
        </div>
      )}
    </Ctx.Provider>
  );
}
