/* ===== Auth screen — login + register (gates the whole app) ===== */
import { useState } from 'react';
import { BrandMark, Icon } from '@/shared/ui/Icon.jsx';
import { useLogin, useRegister } from '@/shared/api';

/** Map a machine error code → Arabic message; fall back to the server detail. */
function errorMessage(err) {
  if (!err) return '';
  const map = {
    invalid_credentials: 'البريد الإلكتروني أو كلمة المرور غير صحيحة.',
    account_suspended: 'هذا الحساب موقوف. تواصل مع الدعم.',
    email_taken: 'هذا البريد مُسجّل بالفعل. سجّل الدخول بدلاً من ذلك.',
    handle_taken: 'اسم المستخدم محجوز، اختر اسماً آخر.',
    validation_failed: 'تحقّق من صحة البيانات المُدخلة.',
    network_error: 'تعذّر الاتصال بالخادم. تأكّد من تشغيل واجهة الـ API أو استخدم الدخول التجريبي.',
  };
  return map[err.code] || err.detail || 'حدث خطأ غير متوقّع، حاول مجدداً.';
}

export function AuthScreen() {
  const [mode, setMode] = useState('login'); // 'login' | 'register'
  const [form, setForm] = useState({ name: '', email: '', password: '', handle: '' });
  const login = useLogin();
  const register = useRegister();

  const busy = login.isPending || register.isPending;
  const error = login.error || register.error;
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = (e) => {
    e.preventDefault();
    if (busy) return;
    if (mode === 'login') {
      login.mutate({ email: form.email.trim(), password: form.password });
    } else {
      register.mutate({
        name: form.name.trim(),
        email: form.email.trim(),
        password: form.password,
        handle: form.handle.trim() || undefined,
      });
    }
  };

  return (
    <div className="auth-root" style={{ minHeight: '100vh', display: 'grid', gridTemplateColumns: '1fr 1fr', background: 'var(--paper)' }}>
      {/* brand panel */}
      <div className="auth-brand" style={{ background: 'linear-gradient(150deg,var(--ink),#2A2840)', color: '#fff', padding: 48,
        display: 'flex', flexDirection: 'column', justifyContent: 'space-between', position: 'relative', overflow: 'hidden' }}>
        <div style={{ position: 'absolute', inset: 0, opacity: 0.5,
          backgroundImage: 'radial-gradient(circle at 20% 30%,#12B88633,transparent 40%),radial-gradient(circle at 80% 70%,#6B53F233,transparent 40%)' }} />
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, position: 'relative' }}>
          <BrandMark size={40} />
          <div>
            <div style={{ fontWeight: 800, fontSize: 22 }}>نواة</div>
            <div className="mono" style={{ fontSize: 12, opacity: 0.7 }}>nawah.dev</div>
          </div>
        </div>
        <div style={{ position: 'relative' }}>
          <h1 style={{ fontSize: 30, fontWeight: 800, lineHeight: 1.4, margin: '0 0 12px' }}>حاضنة المبرمجين العرب</h1>
          <p style={{ fontSize: 15, opacity: 0.82, lineHeight: 1.9, maxWidth: 430 }}>
            تعلّم البرمجة بالمسارات والتحديات، احصل على شهادات معتمدة، وتواصل مع المجتمع والموجّهين.
          </p>
        </div>
        <div className="mono" style={{ position: 'relative', fontSize: 12, opacity: 0.6 }}>© 2026 Nawah</div>
      </div>

      {/* form panel */}
      <div style={{ display: 'grid', placeItems: 'center', padding: 40 }}>
        <div style={{ width: '100%', maxWidth: 380 }}>
          <h2 style={{ fontSize: 24, fontWeight: 800, margin: '0 0 4px' }}>
            {mode === 'login' ? 'تسجيل الدخول' : 'إنشاء حساب جديد'}
          </h2>
          <p style={{ color: 'var(--muted)', fontSize: 13.5, margin: '0 0 24px' }}>
            {mode === 'login' ? 'أهلاً بعودتك! أدخل بياناتك للمتابعة.' : 'ابدأ رحلتك التعليمية في دقائق.'}
          </p>

          {error && (
            <div style={{ background: '#FFEBE3', color: 'var(--coral)', borderRadius: 12, padding: '11px 14px',
              fontSize: 13, marginBottom: 16, display: 'flex', gap: 8, alignItems: 'center', lineHeight: 1.5 }}>
              <Icon name="bell" size={16} /> {errorMessage(error)}
            </div>
          )}

          <form onSubmit={submit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {mode === 'register' && (
              <Field label="الاسم الكامل" value={form.name} onChange={set('name')} placeholder="مثال: سارة الحارثي" required />
            )}
            <Field label="البريد الإلكتروني" type="email" dir="ltr" value={form.email} onChange={set('email')} placeholder="you@nawah.dev" required />
            <Field label="كلمة المرور" type="password" dir="ltr" value={form.password} onChange={set('password')} placeholder="••••••••" required minLength={8} />
            {mode === 'register' && (
              <Field label="اسم المستخدم (اختياري)" dir="ltr" value={form.handle} onChange={set('handle')} placeholder="sara_dev" pattern="[a-z0-9_]{3,20}" />
            )}
            <button type="submit" className="btn btn-accent" disabled={busy} style={{ marginTop: 6, height: 44, justifyContent: 'center' }}>
              {busy ? 'جارٍ…' : mode === 'login' ? 'تسجيل الدخول' : 'إنشاء الحساب'}
            </button>
          </form>

          <p style={{ textAlign: 'center', marginTop: 22, fontSize: 13.5, color: 'var(--muted)' }}>
            {mode === 'login' ? 'ليس لديك حساب؟ ' : 'لديك حساب بالفعل؟ '}
            <button type="button" className="btn-link" style={{ color: 'var(--accent-ink)', fontWeight: 700 }}
              onClick={() => setMode((m) => (m === 'login' ? 'register' : 'login'))}>
              {mode === 'login' ? 'أنشئ حساباً' : 'سجّل الدخول'}
            </button>
          </p>
        </div>
      </div>

      <style>{`@media(max-width:820px){.auth-root{grid-template-columns:1fr!important}.auth-brand{display:none!important}}`}</style>
    </div>
  );
}

function Field({ label, ...props }) {
  return (
    <label style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
      <span style={{ fontSize: 12.5, fontWeight: 600, color: 'var(--ink-2)' }}>{label}</span>
      <input {...props} style={{ height: 42, border: '1px solid var(--line-strong)', borderRadius: 10, padding: '0 13px',
        fontSize: 14, outline: 'none', background: 'var(--surface)', fontFamily: 'var(--ui)' }} />
    </label>
  );
}
