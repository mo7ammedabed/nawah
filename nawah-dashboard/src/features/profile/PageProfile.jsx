/* ===== Profile & Certificates — API-backed ===== */
import { useState } from 'react';
import { Icon, BrandMark } from '@/shared/ui/Icon.jsx';
import { SectionHead } from '@/shared/ui/ui.jsx';
import { PageLoading, PageError } from '@/shared/ui/States.jsx';
import { Modal, MField, fieldInput } from '@/shared/ui/Modal.jsx';
import { useCurrentUser, useUserProfile, useMyCertificates, useMyActivity, useUpdateProfile, api } from '@/shared/api';

export function PageProfile() {
  const me = useCurrentUser();
  const handle = me.data?.user?.handle;
  const profile = useUserProfile(handle);
  const [editOpen, setEditOpen] = useState(false);

  if (me.isPending || profile.isPending) return <PageLoading label="جارٍ تحميل ملفك…" />;
  if (me.isError) return <PageError error={me.error} onRetry={me.refetch} />;
  if (profile.isError) return <PageError error={profile.error} onRetry={profile.refetch} />;

  const u = me.data.user;
  const p = profile.data;

  return (
    <div className="page fade-in">
      {editOpen && <ProfileEditModal user={u} onClose={() => setEditOpen(false)} />}
      {/* header */}
      <div className="card" style={{ padding: 0, overflow: 'hidden', marginBottom: 24 }}>
        <div style={{ height: 96, background: 'linear-gradient(120deg, var(--ink), #2A2840)', position: 'relative' }}>
          <div style={{ position: 'absolute', inset: 0, opacity: .5, backgroundImage: 'radial-gradient(circle at 20% 50%, #12B88633, transparent 40%), radial-gradient(circle at 80% 30%, #6B53F233, transparent 40%)' }} />
        </div>
        <div style={{ padding: '0 30px 24px', display: 'flex', gap: 20, alignItems: 'flex-end', marginTop: -40 }}>
          <div style={{ width: 96, height: 96, borderRadius: 26, background: 'var(--accent)', border: '4px solid var(--surface)', display: 'grid', placeItems: 'center', color: '#fff', fontSize: 38, fontWeight: 700, flex: 'none' }}>{u.initials}</div>
          <div style={{ flex: 1, paddingBottom: 6 }}>
            <h1 style={{ margin: '0 0 3px', fontSize: 24, fontWeight: 700 }}>{u.name}</h1>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, color: 'var(--muted)', fontSize: 13 }}>
              {u.handle && <span className="mono">@{u.handle}</span>}
              <span className="chip" style={{ fontSize: 11.5 }}><Icon name="bolt" size={13} /> المستوى {u.level}{u.levelTitle ? ` · ${u.levelTitle}` : ''}</span>
              {u.joinedAt && <span style={{ fontSize: 12.5 }}>عضو منذ {new Date(u.joinedAt).toLocaleDateString('ar', { year: 'numeric', month: 'long' })}</span>}
            </div>
          </div>
          <button className="btn btn-ghost" style={{ marginBottom: 6 }} onClick={() => setEditOpen(true)}><Icon name="settings" size={17} /> تعديل الملف</button>
        </div>
        <div style={{ display: 'flex', borderTop: '1px solid var(--line)' }}>
          {[['نقاط الخبرة', p.xp.toLocaleString()], ['الترتيب', p.globalRank ? `#${p.globalRank}` : '—'], ['تحديات', p.challengesSolved], ['شهادات', p.certificatesCount], ['سلسلة', `${p.streakDays} يوم`]].map(([l, v], i) => (
            <div key={i} style={{ flex: 1, padding: '16px 22px', borderInlineStart: i ? '1px solid var(--line)' : 'none' }}>
              <div className="mono" style={{ fontSize: 19, fontWeight: 700 }}>{v}</div>
              <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 2 }}>{l}</div>
            </div>
          ))}
        </div>
      </div>

      <div className="grid" style={{ gridTemplateColumns: '1fr 320px', alignItems: 'start' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
          {/* certificates */}
          <div>
            <SectionHead mono="// الشهادات" title="شهاداتك المعتمدة" />
            <CertificatesGrid />
          </div>
          {/* contribution heatmap */}
          <ActivityHeatmap />
        </div>

        {/* right: skills + badges */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
          <div className="card" style={{ padding: '20px 22px' }}>
            <h3 style={{ margin: '0 0 16px', fontSize: 15, fontWeight: 700 }}>المهارات</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 13 }}>
              {p.skills.length === 0 && <span style={{ color: 'var(--muted)', fontSize: 13 }}>لا مهارات بعد</span>}
              {p.skills.map((s) => (
                <div key={s.name}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                    <span className="mono" style={{ fontSize: 12.5 }} dir="ltr">{s.name}</span>
                    <span className="mono" style={{ fontSize: 12, color: 'var(--muted)' }}>{s.value}٪</span>
                  </div>
                  <div className="progress"><i style={{ width: `${s.value}%` }} /></div>
                </div>
              ))}
            </div>
          </div>
          <div className="card" style={{ padding: '20px 22px' }}>
            <h3 style={{ margin: '0 0 16px', fontSize: 15, fontWeight: 700 }}>الأوسمة</h3>
            <div className="grid" style={{ gridTemplateColumns: 'repeat(3,1fr)', gap: 12 }}>
              {p.badges.map((b) => (
                <div key={b.id} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 7, opacity: b.unlocked ? 1 : .45 }}>
                  <div style={{ width: 54, height: 54, borderRadius: 16, background: (b.unlocked ? b.color : '#B9BEC9') + '18', color: b.unlocked ? b.color : '#B9BEC9', display: 'grid', placeItems: 'center' }}>
                    <Icon name={b.unlocked ? b.icon : 'lock'} size={26} />
                  </div>
                  <span style={{ fontSize: 10.5, color: 'var(--muted)', textAlign: 'center', lineHeight: 1.3 }}>{b.name}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function CertificatesGrid() {
  const q = useMyCertificates();
  if (q.isPending) return <PageLoading label="جارٍ تحميل الشهادات…" />;
  if (q.isError) return <PageError error={q.error} onRetry={q.refetch} />;
  return (
    <div className="grid" style={{ gridTemplateColumns: '1fr 1fr' }}>
      {q.data.map((c) => <CertCard key={c.id} c={c} />)}
      <div className="card" style={{ padding: 24, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 10, borderStyle: 'dashed', color: 'var(--muted)', minHeight: 170 }}>
        <Icon name="certificate" size={28} />
        <span style={{ fontSize: 13, textAlign: 'center' }}>أكمل مساراً لتحصل على شهادة جديدة</span>
      </div>
    </div>
  );
}

function CertCard({ c }) {
  const download = async () => {
    try {
      const blob = await api.users.certificateDownload(c.id);
      window.open(URL.createObjectURL(blob), '_blank');
    } catch { /* surfaced elsewhere */ }
  };
  return (
    <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
      <div style={{ padding: '20px 22px', background: `linear-gradient(135deg, ${c.color}12, transparent)`, borderBottom: '1px solid var(--line)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 18 }}>
          <BrandMark size={32} />
          <span style={{ color: c.color }}><Icon name="certificate" size={24} /></span>
        </div>
        <div className="eyebrow" style={{ marginBottom: 4 }}>شهادة إتمام</div>
        <h4 style={{ margin: 0, fontSize: 16, fontWeight: 700 }}>{c.title}</h4>
      </div>
      <div style={{ padding: '12px 22px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div className="mono" style={{ fontSize: 11, color: 'var(--muted)' }}>{c.serialCode} · {new Date(c.issuedAt).toLocaleDateString('ar', { year: 'numeric', month: 'long' })}</div>
        <div style={{ display: 'flex', gap: 6 }}>
          <button className="icon-btn" style={{ width: 32, height: 32 }} onClick={download}><Icon name="download" size={16} /></button>
        </div>
      </div>
    </div>
  );
}

function ActivityHeatmap() {
  const q = useMyActivity('year');
  const colors = ['var(--paper-2)', '#BFE9D7', '#7FD6B0', '#3FC089', 'var(--accent)'];
  const weeks = 26, days = 7;
  // last weeks*days entries, bucketed by event count
  const list = q.data?.days ?? [];
  const tail = list.slice(-weeks * days);
  const bucket = (e) => (e === 0 ? 0 : e <= 2 ? 1 : e <= 4 ? 2 : e <= 7 ? 3 : 4);

  return (
    <div className="card" style={{ padding: '22px 24px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18 }}>
        <h3 style={{ margin: 0, fontSize: 15.5, fontWeight: 700 }}>نشاط التعلّم</h3>
        {q.data && <span className="mono" style={{ fontSize: 12, color: 'var(--muted)' }}>{q.data.total} نشاطاً هذا العام</span>}
      </div>
      {q.isPending ? <div style={{ color: 'var(--muted)', fontSize: 13 }}>جارٍ التحميل…</div>
        : q.isError ? <PageError error={q.error} onRetry={q.refetch} />
        : (
          <>
            <div style={{ display: 'grid', gridTemplateColumns: `repeat(${weeks},1fr)`, gap: 4, direction: 'ltr' }}>
              {Array.from({ length: weeks }).map((_, w) => (
                <div key={w} style={{ display: 'grid', gridTemplateRows: `repeat(${days},1fr)`, gap: 4 }}>
                  {Array.from({ length: days }).map((_, d) => {
                    const entry = tail[w * days + d];
                    return <div key={d} title={entry?.date || 'نشاط'} style={{ aspectRatio: '1', borderRadius: 3, background: colors[entry ? bucket(entry.events ?? entry.lessons ?? 0) : 0] }} />;
                  })}
                </div>
              ))}
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, justifyContent: 'flex-end', marginTop: 12, fontSize: 11, color: 'var(--muted)' }} className="mono">
              أقل {colors.map((c, i) => <span key={i} style={{ width: 11, height: 11, borderRadius: 3, background: c }} />)} أكثر
            </div>
          </>
        )}
    </div>
  );
}

function ProfileEditModal({ user, onClose }) {
  const update = useUpdateProfile();
  const [form, setForm] = useState({ name: user.name || '', handle: user.handle || '', accentColor: user.accentColor || '#12B886', isAvailableForHire: !!user.isAvailableForHire });
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));
  const save = () => update.mutate(
    { name: form.name.trim(), handle: form.handle.trim() || undefined, accentColor: form.accentColor, isAvailableForHire: form.isAvailableForHire },
    { onSuccess: onClose },
  );
  return (
    <Modal open onClose={onClose} title="تعديل الملف"
      footer={<>
        <button className="btn btn-ghost btn-sm" onClick={onClose}>إلغاء</button>
        <button className="btn btn-accent btn-sm" disabled={update.isPending || !form.name.trim()} onClick={save}>{update.isPending ? 'جارٍ…' : 'حفظ'}</button>
      </>}>
      <MField label="الاسم"><input style={fieldInput} value={form.name} onChange={(e) => set('name', e.target.value)} /></MField>
      <MField label="اسم المستخدم"><input style={fieldInput} dir="ltr" value={form.handle} onChange={(e) => set('handle', e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, ''))} placeholder="sara_dev" /></MField>
      <MField label="لون الحساب"><input type="color" value={form.accentColor} onChange={(e) => set('accentColor', e.target.value)} style={{ ...fieldInput, padding: 4, width: 64 }} /></MField>
      <label style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 13.5, cursor: 'pointer', marginTop: 4 }}>
        <input type="checkbox" checked={form.isAvailableForHire} onChange={(e) => set('isAvailableForHire', e.target.checked)} />
        متاح للعمل (يظهر للشركات)
      </label>
      {update.isError && <p style={{ color: 'var(--coral)', fontSize: 12.5, marginTop: 12 }}>{update.error?.fieldError?.('handle') || update.error?.detail || 'تعذّر الحفظ'}</p>}
    </Modal>
  );
}
