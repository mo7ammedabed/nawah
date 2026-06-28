/* ===== Content authoring — My Paths + smart Path Builder (mentor/admin · content.author) ===== */
import React from 'react';
import { Icon } from '@/shared/ui/Icon.jsx';
import { LangBadge } from '@/shared/ui/ui.jsx';
import { LANG } from '@/shared/config/lang.js';
import { PageLoading, PageError } from '@/shared/ui/States.jsx';
import { useMyPaths, useSubmitPath, useCreateAuthoredPath, useUploadVideo } from '@/shared/api';

const LEVELS = [['beginner', 'مبتدئ'], ['intermediate', 'متوسط'], ['advanced', 'متقدم']];
const LEVEL_LABEL = Object.fromEntries(LEVELS);
const COLOR_PRESETS = ['#3776AB', '#3A9BE0', '#12B886', '#6B53F2', '#F5B53D', '#FF6A45', '#0E9568', '#E0492A'];
const STATUS = {
  draft: ['مسودّة', '#B8860B', '#FDF3DD'],
  pending_approval: ['بانتظار الموافقة', '#3A9BE0', '#E8F2FB'],
  published: ['منشور', 'var(--accent-ink)', 'var(--accent-soft)'],
};

export function AuthoringPage() {
  const [building, setBuilding] = React.useState(false);
  if (building) return <PathBuilder onDone={() => setBuilding(false)} />;
  return <MyPaths onNew={() => setBuilding(true)} />;
}

function MyPaths({ onNew }) {
  const q = useMyPaths();
  const submit = useSubmitPath();
  return (
    <div className="page fade-in">
      <div className="page-head" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 20 }}>
        <div><div className="eyebrow" style={{ marginBottom: 8 }}>// تأليف المحتوى</div><h1 className="page-title">مساراتي</h1><p className="page-sub">أنشئ مساراً بالفيديوهات والتمارين، ثم أرسله للموافقة. لا يصل للطلاب إلا بعد النشر.</p></div>
        <button className="btn btn-accent" onClick={onNew}><Icon name="plus" size={18} /> مسار جديد</button>
      </div>

      {q.isPending ? <PageLoading label="جارٍ تحميل مساراتك…" />
        : q.isError ? <PageError error={q.error} onRetry={q.refetch} />
        : q.data.length === 0 ? <div className="card" style={{ padding: 30, textAlign: 'center', color: 'var(--muted)' }}>لا مسارات بعد — ابدأ بإنشاء واحد.</div>
        : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {q.data.map((p) => {
              const [label, color, bg] = STATUS[p.status] || STATUS.draft;
              return (
                <div key={p.id} className="card" style={{ padding: '18px 22px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                    <span style={{ width: 42, height: 42, borderRadius: 11, background: 'var(--surface-2)', display: 'grid', placeItems: 'center', color: 'var(--ink-2)', flex: 'none' }}><Icon name="layers" size={20} /></span>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontWeight: 700, fontSize: 15 }}>{p.title}</div>
                      <div className="mono" style={{ fontSize: 11.5, color: 'var(--muted)', marginTop: 3 }}>{p.slug} · {p.modulesCount} وحدات · {p.lessonsCount} دروس</div>
                    </div>
                    <span className="tag-mono" style={{ background: bg, color }}>{label}</span>
                    {p.status === 'draft' && <button className="btn btn-primary btn-sm" disabled={submit.isPending} onClick={() => submit.mutate(p.id)}><Icon name="send" size={15} /> إرسال للموافقة</button>}
                    {p.status === 'published' && <a className="btn btn-ghost btn-sm" href="index.html">عرض الطالب</a>}
                  </div>
                  {p.status === 'draft' && p.reviewNote && (
                    <div style={{ marginTop: 12, background: '#FFEBE3', color: '#E0492A', borderRadius: 10, padding: '10px 13px', fontSize: 13, display: 'flex', gap: 8 }}>
                      <Icon name="bell" size={16} /> <span><b>سبب الرفض:</b> {p.reviewNote}</span>
                    </div>
                  )}
                  {submit.isError && submit.variables === p.id && <div style={{ marginTop: 10, color: 'var(--coral)', fontSize: 12.5 }}>{submit.error?.detail || 'تعذّر الإرسال (يلزم وحدة واحدة على الأقل).'}</div>}
                </div>
              );
            })}
          </div>
        )}
    </div>
  );
}

/* ── Builder state helpers ───────────────────────────────────────────── */
let _uid = 0;
const uid = () => `k${++_uid}`;
const newTest = () => ({ name: '', matcher: '' });
const newLesson = (type = 'video') => ({ key: uid(), title: '', type, durationMinutes: 10, videoUrl: '', videoProvider: 'file', starterCode: '', instructionsMd: '', tests: [newTest()] });
const newModule = () => ({ key: uid(), title: '', open: true, lessons: [newLesson('video')] });
const move = (arr, i, dir) => { const j = i + dir; if (j < 0 || j >= arr.length) return arr; const c = [...arr]; [c[i], c[j]] = [c[j], c[i]]; return c; };

export function PathBuilder({ onDone }) {
  const [p, setP] = React.useState({ title: '', languageCode: 'python', level: 'beginner', slug: '', blurb: '', estimatedHours: 10, color: '#3776AB', tags: [] });
  const [modules, setModules] = React.useState([newModule()]);
  const create = useCreateAuthoredPath();

  const setField = (k, v) => setP((s) => ({ ...s, [k]: v }));
  const setModule = (mi, patch) => setModules((ms) => ms.map((m, i) => i === mi ? { ...m, ...patch } : m));
  const setLesson = (mi, li, patch) => setModules((ms) => ms.map((m, i) => i !== mi ? m : { ...m, lessons: m.lessons.map((l, j) => j === li ? { ...l, ...patch } : l) }));

  // derived
  const lessons = modules.flatMap((m) => m.lessons);
  const totalMin = lessons.reduce((a, l) => a + (Number(l.durationMinutes) || 0), 0);
  const videos = lessons.filter((l) => l.type === 'video').length;
  const exercises = lessons.filter((l) => l.type === 'code').length;

  // validation checklist
  const checks = [
    { ok: !!p.title.trim(), label: 'عنوان المسار' },
    { ok: modules.length > 0, label: 'وحدة واحدة على الأقل' },
    { ok: modules.every((m) => m.title.trim()), label: 'كل وحدة لها عنوان' },
    { ok: lessons.length > 0 && lessons.every((l) => l.title.trim()), label: 'كل درس له عنوان' },
    { ok: lessons.filter((l) => l.type === 'video').every((l) => l.videoUrl), label: 'كل درس فيديو له فيديو مرفوع' },
  ];
  const valid = checks.every((c) => c.ok);

  const save = () => {
    const tree = {
      title: p.title.trim(), languageCode: p.languageCode, level: p.level,
      slug: p.slug.trim() || undefined, blurb: p.blurb.trim() || undefined,
      estimatedHours: Number(p.estimatedHours) || 0, color: p.color, tags: p.tags,
      modules: modules.map((m, mi) => ({
        title: m.title.trim(), sort: mi + 1, isLockedByDefault: mi > 0,
        lessons: m.lessons.map((l, li) => ({
          title: l.title.trim(), type: l.type, durationMinutes: Number(l.durationMinutes) || 0, sort: li + 1,
          ...(l.type === 'video'
            ? { videoUrl: l.videoUrl, videoProvider: l.videoProvider || 'file' }
            : { starterCode: l.starterCode, instructionsMd: l.instructionsMd, tests: l.tests.filter((t) => t.name.trim()).map((t, ti) => ({ name: t.name.trim(), matcher: t.matcher.trim() || undefined, weight: 1, sort: ti + 1 })) }),
        })),
      })),
    };
    create.mutate(tree, { onSuccess: onDone });
  };

  return (
    <div className="page fade-in">
      <button className="btn btn-ghost btn-sm" onClick={onDone} style={{ marginBottom: 16 }}><Icon name="arrowR" size={16} /> مساراتي</button>
      <div className="page-head"><div className="eyebrow" style={{ marginBottom: 8 }}>// مسار جديد</div><h1 className="page-title">منشئ المسار</h1><p className="page-sub">ابنِ الشجرة كاملة، شاهد المعاينة الحيّة، ثم احفظها كمسودّة.</p></div>

      <div className="grid" style={{ gridTemplateColumns: '1fr 330px', alignItems: 'start', gap: 22 }}>
        {/* ── builder column ── */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          {/* path details */}
          <div className="card" style={{ padding: 22 }}>
            <div className="eyebrow" style={{ marginBottom: 16 }}>// تفاصيل المسار</div>
            <Field label="عنوان المسار">
              <input className="nw-in" style={{ fontSize: 16, fontWeight: 600, height: 46 }} value={p.title} onChange={(e) => setField('title', e.target.value)} placeholder="مثال: مسار بايثون للمبتدئين" autoFocus />
            </Field>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14, marginTop: 14 }}>
              <Field label="المُعرّف (slug)" hint={p.slug ? `nawah.dev/paths/${p.slug}` : 'يُولّد تلقائياً إن تُرك فارغاً'}>
                <input className="nw-in" dir="ltr" value={p.slug} onChange={(e) => setField('slug', e.target.value.toLowerCase().replace(/\s+/g, '-'))} placeholder="py-intro" />
              </Field>
              <Field label="ساعات تقديرية" hint={`إجمالي الدروس ${totalMin} دقيقة ≈ ${Math.max(1, Math.round(totalMin / 60))} ساعة`}>
                <div style={{ display: 'flex', gap: 8 }}>
                  <input className="nw-in" type="number" min="1" value={p.estimatedHours} onChange={(e) => setField('estimatedHours', e.target.value)} />
                  <button className="btn btn-ghost btn-sm" type="button" title="اقترِح من مدّة الدروس" onClick={() => setField('estimatedHours', Math.max(1, Math.round(totalMin / 60)))}><Icon name="sparkle" size={14} /></button>
                </div>
              </Field>
            </div>

            <div style={{ marginTop: 14 }}>
              <Label>اللغة</Label>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                {Object.entries(LANG).map(([code, l]) => (
                  <button key={code} type="button" onClick={() => { setField('languageCode', code); if (COLOR_PRESETS.includes(p.color) || !p.title) setField('color', l.color); }}
                    className="chip" style={p.languageCode === code ? { borderColor: l.color, background: l.color + '14', color: l.color, fontWeight: 700 } : {}}>
                    <span style={{ width: 8, height: 8, borderRadius: '50%', background: l.color, display: 'inline-block', marginInlineEnd: 6 }} />{l.name}
                  </button>
                ))}
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14, marginTop: 14, alignItems: 'start' }}>
              <div>
                <Label>المستوى</Label>
                <Segmented options={LEVELS} value={p.level} onChange={(v) => setField('level', v)} />
              </div>
              <div>
                <Label>اللون</Label>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                  {COLOR_PRESETS.map((c) => (
                    <button key={c} type="button" onClick={() => setField('color', c)} title={c}
                      style={{ width: 26, height: 26, borderRadius: 8, background: c, border: p.color === c ? '2px solid var(--ink)' : '2px solid transparent', boxShadow: p.color === c ? '0 0 0 2px var(--surface)' : 'none', cursor: 'pointer' }} />
                  ))}
                  <label style={{ width: 26, height: 26, borderRadius: 8, border: '1px dashed var(--line-strong)', display: 'grid', placeItems: 'center', cursor: 'pointer', color: 'var(--muted)' }} title="لون مخصّص">
                    <Icon name="plus" size={13} />
                    <input type="color" value={p.color} onChange={(e) => setField('color', e.target.value)} style={{ position: 'absolute', opacity: 0, width: 0, height: 0 }} />
                  </label>
                </div>
              </div>
            </div>

            <Field label="وصف مختصر" style={{ marginTop: 14 }}>
              <textarea className="nw-in" style={{ minHeight: 60 }} value={p.blurb} onChange={(e) => setField('blurb', e.target.value)} placeholder="من الصفر إلى أول تطبيق…" />
            </Field>

            <Field label="وسوم" style={{ marginTop: 14 }} hint="اكتب ثم Enter لإضافة وسم">
              <TagInput tags={p.tags} onChange={(t) => setField('tags', t)} />
            </Field>
          </div>

          {/* curriculum */}
          <div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
              <div className="eyebrow">// المنهج · {modules.length} وحدات · {lessons.length} دروس</div>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {modules.map((m, mi) => (
                <ModuleCard key={m.key} m={m} index={mi} count={modules.length}
                  onPatch={(patch) => setModule(mi, patch)}
                  onMove={(dir) => setModules((ms) => move(ms, mi, dir))}
                  onDuplicate={() => setModules((ms) => [...ms.slice(0, mi + 1), { ...m, key: uid(), lessons: m.lessons.map((l) => ({ ...l, key: uid() })) }, ...ms.slice(mi + 1)])}
                  onRemove={() => setModules((ms) => ms.filter((_, i) => i !== mi))}
                  onLessonPatch={(li, patch) => setLesson(mi, li, patch)}
                  onLessonAdd={(type) => setModule(mi, { lessons: [...m.lessons, newLesson(type)], open: true })}
                  onLessonMove={(li, dir) => setModule(mi, { lessons: move(m.lessons, li, dir) })}
                  onLessonDuplicate={(li) => setModule(mi, { lessons: [...m.lessons.slice(0, li + 1), { ...m.lessons[li], key: uid() }, ...m.lessons.slice(li + 1)] })}
                  onLessonRemove={(li) => setModule(mi, { lessons: m.lessons.filter((_, j) => j !== li) })}
                />
              ))}
              {modules.length === 0 && <div className="card" style={{ padding: 24, textAlign: 'center', color: 'var(--muted)', borderStyle: 'dashed' }}>لا وحدات — أضف أول وحدة.</div>}
            </div>
            <button className="btn btn-ghost" style={{ marginTop: 12, width: '100%', borderStyle: 'dashed' }} onClick={() => setModules((ms) => [...ms, newModule()])}><Icon name="plus" size={16} /> وحدة جديدة</button>
          </div>
        </div>

        {/* ── live preview + summary + save (sticky) ── */}
        <div style={{ position: 'sticky', top: 88, display: 'flex', flexDirection: 'column', gap: 16 }}>
          <PreviewCard p={p} stats={{ modules: modules.length, lessons: lessons.length }} />

          <div className="card" style={{ padding: 18 }}>
            <div className="eyebrow" style={{ marginBottom: 12 }}>الملخّص</div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              <Stat n={modules.length} l="وحدات" />
              <Stat n={lessons.length} l="دروس" />
              <Stat n={videos} l="فيديو" />
              <Stat n={exercises} l="تمرين" />
              <Stat n={totalMin} l="دقيقة" />
              <Stat n={p.tags.length} l="وسوم" />
            </div>
            <div style={{ height: 1, background: 'var(--line)', margin: '14px 0' }} />
            <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
              {checks.map((c, i) => (
                <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12.5, color: c.ok ? 'var(--ink-2)' : 'var(--muted)' }}>
                  <span style={{ width: 18, height: 18, borderRadius: 6, display: 'grid', placeItems: 'center', background: c.ok ? 'var(--accent-soft)' : 'var(--surface-2)', color: c.ok ? 'var(--accent)' : 'var(--muted-2)', flex: 'none' }}>
                    <Icon name={c.ok ? 'check' : 'plus'} size={11} style={c.ok ? {} : { transform: 'rotate(45deg)' }} />
                  </span>
                  {c.label}
                </div>
              ))}
            </div>
          </div>

          <div className="card" style={{ padding: 14 }}>
            {create.isError && <div style={{ color: 'var(--coral)', fontSize: 12.5, marginBottom: 10 }}>{create.error?.detail || 'تعذّر الحفظ'}</div>}
            <button className="btn btn-accent" style={{ width: '100%', height: 44 }} disabled={!valid || create.isPending} onClick={save}>
              <Icon name="check" size={17} /> {create.isPending ? 'جارٍ الحفظ…' : 'حفظ كمسودّة'}
            </button>
            <button className="btn btn-ghost" style={{ width: '100%', marginTop: 8 }} onClick={onDone}>إلغاء</button>
          </div>
        </div>
      </div>

      <BuilderStyles />
    </div>
  );
}

/* ── Module card (collapsible + controls) ────────────────────────────── */
function ModuleCard({ m, index, count, onPatch, onMove, onDuplicate, onRemove, onLessonPatch, onLessonAdd, onLessonMove, onLessonDuplicate, onLessonRemove }) {
  const pct = m.lessons.length;
  return (
    <div className="card" style={{ overflow: 'hidden' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '14px 16px', background: 'var(--surface-2)' }}>
        <button className="nw-iconbtn" onClick={() => onPatch({ open: !m.open })} title={m.open ? 'طيّ' : 'فتح'}>
          <Icon name="chevD" size={16} style={{ transform: m.open ? 'none' : 'rotate(-90deg)', transition: '.2s' }} />
        </button>
        <span className="mono" style={{ width: 26, height: 26, borderRadius: 8, background: 'var(--ink)', color: '#fff', display: 'grid', placeItems: 'center', fontWeight: 700, fontSize: 12.5, flex: 'none' }}>{index + 1}</span>
        <input className="nw-in" style={{ flex: 1, background: 'var(--surface)' }} value={m.title} onChange={(e) => onPatch({ title: e.target.value })} placeholder={`عنوان الوحدة ${index + 1}`} />
        <span className="mono" style={{ fontSize: 11.5, color: 'var(--muted)', whiteSpace: 'nowrap' }}>{pct} دروس</span>
        <div style={{ display: 'flex', gap: 2 }}>
          <button className="nw-iconbtn" disabled={index === 0} onClick={() => onMove(-1)} title="لأعلى"><Icon name="arrowL" size={15} style={{ transform: 'rotate(90deg)' }} /></button>
          <button className="nw-iconbtn" disabled={index === count - 1} onClick={() => onMove(1)} title="لأسفل"><Icon name="arrowL" size={15} style={{ transform: 'rotate(-90deg)' }} /></button>
          <button className="nw-iconbtn" onClick={onDuplicate} title="نسخ"><Icon name="layers" size={15} /></button>
          <button className="nw-iconbtn nw-danger" onClick={onRemove} title="حذف"><Icon name="plus" size={15} style={{ transform: 'rotate(45deg)' }} /></button>
        </div>
      </div>

      {m.open && (
        <div style={{ padding: '12px 16px 16px' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {m.lessons.map((l, li) => (
              <LessonRow key={l.key} l={l} index={li} count={m.lessons.length}
                onPatch={(patch) => onLessonPatch(li, patch)}
                onMove={(dir) => onLessonMove(li, dir)}
                onDuplicate={() => onLessonDuplicate(li)}
                onRemove={() => onLessonRemove(li)} />
            ))}
            {m.lessons.length === 0 && <div style={{ color: 'var(--muted)', fontSize: 12.5, padding: '8px 4px' }}>لا دروس بعد.</div>}
          </div>
          <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
            <button className="btn btn-ghost btn-sm" onClick={() => onLessonAdd('video')}><Icon name="play" size={14} /> درس فيديو</button>
            <button className="btn btn-ghost btn-sm" onClick={() => onLessonAdd('code')}><Icon name="code" size={14} /> تمرين كود</button>
          </div>
        </div>
      )}
    </div>
  );
}

/* ── Lesson row ──────────────────────────────────────────────────────── */
function LessonRow({ l, index, count, onPatch, onMove, onDuplicate, onRemove }) {
  return (
    <div style={{ border: '1px solid var(--line)', borderRadius: 12, padding: 12, background: 'var(--surface)' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <span style={{ width: 28, height: 28, borderRadius: 8, display: 'grid', placeItems: 'center', flex: 'none', background: l.type === 'video' ? '#3A9BE018' : 'var(--code-green, #12B886)18', color: l.type === 'video' ? '#3A9BE0' : '#12B886' }}>
          <Icon name={l.type === 'video' ? 'play' : 'code'} size={15} />
        </span>
        <input className="nw-in" style={{ flex: 1 }} value={l.title} onChange={(e) => onPatch({ title: e.target.value })} placeholder="عنوان الدرس" />
        <div style={{ display: 'flex', alignItems: 'center', gap: 4, background: 'var(--surface-2)', border: '1px solid var(--line)', borderRadius: 9, padding: '0 8px', height: 38 }}>
          <input className="nw-bare" type="number" min="0" style={{ width: 40, textAlign: 'center' }} value={l.durationMinutes} onChange={(e) => onPatch({ durationMinutes: e.target.value })} />
          <span style={{ fontSize: 11, color: 'var(--muted)' }}>د</span>
        </div>
        <div style={{ display: 'flex', gap: 2 }}>
          <button className="nw-iconbtn" disabled={index === 0} onClick={() => onMove(-1)} title="لأعلى"><Icon name="arrowL" size={14} style={{ transform: 'rotate(90deg)' }} /></button>
          <button className="nw-iconbtn" disabled={index === count - 1} onClick={() => onMove(1)} title="لأسفل"><Icon name="arrowL" size={14} style={{ transform: 'rotate(-90deg)' }} /></button>
          <button className="nw-iconbtn" onClick={onDuplicate} title="نسخ"><Icon name="layers" size={14} /></button>
          <button className="nw-iconbtn nw-danger" onClick={onRemove} title="حذف"><Icon name="plus" size={14} style={{ transform: 'rotate(45deg)' }} /></button>
        </div>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 10 }}>
        <Segmented small options={[['video', 'فيديو'], ['code', 'كود']]} value={l.type} onChange={(v) => onPatch({ type: v })} />
        <div style={{ flex: 1 }} />
      </div>

      {l.type === 'video'
        ? <div style={{ marginTop: 10 }}><VideoDropzone value={l.videoUrl} onUploaded={(url, provider) => onPatch({ videoUrl: url, videoProvider: provider })} onClear={() => onPatch({ videoUrl: '' })} /></div>
        : (
          <div style={{ marginTop: 10, display: 'flex', flexDirection: 'column', gap: 8 }}>
            <input className="nw-in" value={l.instructionsMd} onChange={(e) => onPatch({ instructionsMd: e.target.value })} placeholder="تعليمات التمرين…" />
            <textarea className="nw-in mono" dir="ltr" style={{ minHeight: 64, fontSize: 12.5 }} value={l.starterCode} onChange={(e) => onPatch({ starterCode: e.target.value })} placeholder="# كود البداية" />
            <div style={{ fontSize: 11.5, color: 'var(--muted)', display: 'flex', alignItems: 'center', gap: 6 }}><Icon name="checkCircle" size={13} /> الاختبارات</div>
            {l.tests.map((t, ti) => (
              <div key={ti} style={{ display: 'flex', gap: 8 }}>
                <input className="nw-in" style={{ flex: 1 }} value={t.name} onChange={(e) => onPatch({ tests: l.tests.map((x, i) => i === ti ? { ...x, name: e.target.value } : x) })} placeholder="اسم الاختبار" />
                <input className="nw-in mono" dir="ltr" style={{ width: 150 }} value={t.matcher} onChange={(e) => onPatch({ tests: l.tests.map((x, i) => i === ti ? { ...x, matcher: e.target.value } : x) })} placeholder="matcher" />
                {l.tests.length > 1 && <button className="nw-iconbtn nw-danger" onClick={() => onPatch({ tests: l.tests.filter((_, i) => i !== ti) })}><Icon name="plus" size={14} style={{ transform: 'rotate(45deg)' }} /></button>}
              </div>
            ))}
            <button className="btn-link" style={{ fontSize: 12, color: 'var(--accent-ink)', alignSelf: 'flex-start' }} onClick={() => onPatch({ tests: [...l.tests, newTest()] })}>+ اختبار</button>
          </div>
        )}
    </div>
  );
}

/* ── Video dropzone ──────────────────────────────────────────────────── */
function VideoDropzone({ value, onUploaded, onClear }) {
  const upload = useUploadVideo();
  const [drag, setDrag] = React.useState(false);
  const send = (file) => { if (file) upload.mutate(file, { onSuccess: (v) => onUploaded(v.url, v.provider) }); };

  if (value) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '10px 12px', borderRadius: 10, background: 'var(--accent-soft)', border: '1px solid var(--accent)' }}>
        <span style={{ color: 'var(--accent)' }}><Icon name="checkCircle" size={18} /></span>
        <span className="mono" dir="ltr" style={{ flex: 1, fontSize: 12, color: 'var(--accent-ink)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{value.split('/').pop()}</span>
        <button className="btn-link" style={{ fontSize: 12, color: 'var(--coral)' }} onClick={onClear}>تغيير</button>
      </div>
    );
  }
  return (
    <label
      onDragOver={(e) => { e.preventDefault(); setDrag(true); }} onDragLeave={() => setDrag(false)}
      onDrop={(e) => { e.preventDefault(); setDrag(false); send(e.dataTransfer.files?.[0]); }}
      style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, padding: '16px', borderRadius: 10, cursor: 'pointer',
        border: `1.5px dashed ${drag ? 'var(--accent)' : 'var(--line-strong)'}`, background: drag ? 'var(--accent-soft)' : 'var(--surface-2)', color: 'var(--muted)', fontSize: 13, transition: '.15s' }}>
      {upload.isPending
        ? <><span className="nw-spin" style={{ width: 18, height: 18, borderRadius: '50%', border: '2px solid var(--line)', borderTopColor: 'var(--accent)' }} /> جارٍ الرفع…</>
        : <><Icon name="play" size={16} /> اسحب فيديو هنا أو اضغط للرفع</>}
      <input type="file" accept="video/*" onChange={(e) => send(e.target.files?.[0])} style={{ display: 'none' }} />
      {upload.isError && <span style={{ color: 'var(--coral)', fontSize: 11.5 }}>{upload.error?.detail || 'فشل الرفع'}</span>}
    </label>
  );
}

/* ── Live preview card (student-facing look) ─────────────────────────── */
function PreviewCard({ p, stats }) {
  return (
    <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
      <div style={{ height: 84, background: `linear-gradient(135deg, ${p.color}, ${p.color}CC)`, position: 'relative', display: 'flex', alignItems: 'center', padding: '0 18px' }}>
        <span style={{ width: 42, height: 42, borderRadius: 12, background: 'rgba(255,255,255,.22)', display: 'grid', placeItems: 'center', color: '#fff', backdropFilter: 'blur(4px)' }}><Icon name="layers" size={22} /></span>
        <span className="tag-mono" style={{ position: 'absolute', top: 12, insetInlineEnd: 14, background: 'rgba(255,255,255,.22)', color: '#fff', padding: '4px 9px', borderRadius: 6 }}>{LEVEL_LABEL[p.level]}</span>
      </div>
      <div style={{ padding: '14px 18px 16px' }}>
        <div style={{ marginBottom: 8 }}><LangBadge lang={p.languageCode} /></div>
        <h3 style={{ margin: '0 0 6px', fontSize: 16, fontWeight: 700 }}>{p.title || 'عنوان المسار'}</h3>
        <p style={{ margin: '0 0 12px', fontSize: 12.5, color: 'var(--muted)', lineHeight: 1.55, minHeight: 18 }}>{p.blurb || (p.tags.length ? p.tags.join(' · ') : 'وصف المسار سيظهر هنا…')}</p>
        {p.tags.length > 0 && (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 12 }}>
            {p.tags.slice(0, 4).map((t) => <span key={t} className="tag-mono" style={{ background: 'var(--surface-2)', color: 'var(--muted)', border: '1px solid var(--line)' }}>{t}</span>)}
          </div>
        )}
        <div style={{ display: 'flex', gap: 14, fontSize: 12, color: 'var(--muted)', paddingTop: 12, borderTop: '1px solid var(--line)' }} className="mono">
          <span><Icon name="layers" size={13} style={{ verticalAlign: -2 }} /> {stats.modules}</span>
          <span><Icon name="book" size={13} style={{ verticalAlign: -2 }} /> {stats.lessons}</span>
          <span><Icon name="clock" size={13} style={{ verticalAlign: -2 }} /> {p.estimatedHours}س</span>
        </div>
      </div>
    </div>
  );
}

/* ── Small pieces ────────────────────────────────────────────────────── */
function Label({ children }) { return <span style={{ display: 'block', fontSize: 12, fontWeight: 600, color: 'var(--ink-2)', marginBottom: 7 }}>{children}</span>; }
function Field({ label, hint, children, style }) {
  return (
    <label style={{ display: 'block', ...style }}>
      <Label>{label}</Label>
      {children}
      {hint && <span className="mono" dir={hint.startsWith('nawah') ? 'ltr' : 'rtl'} style={{ display: 'block', fontSize: 10.5, color: 'var(--muted-2)', marginTop: 5 }}>{hint}</span>}
    </label>
  );
}
function Segmented({ options, value, onChange, small }) {
  return (
    <div className="nw-seg">
      {options.map(([v, l]) => (
        <button key={v} type="button" className={value === v ? 'on' : ''} style={small ? { padding: '5px 12px' } : {}} onClick={() => onChange(v)}>{l}</button>
      ))}
    </div>
  );
}
function Stat({ n, l }) {
  return (
    <div style={{ background: 'var(--surface-2)', borderRadius: 10, padding: '10px 12px' }}>
      <div className="mono" style={{ fontSize: 18, fontWeight: 700 }}>{n}</div>
      <div style={{ fontSize: 11, color: 'var(--muted)' }}>{l}</div>
    </div>
  );
}
function TagInput({ tags, onChange }) {
  const [draft, setDraft] = React.useState('');
  const add = () => { const t = draft.trim().replace(/,$/, ''); if (t && !tags.includes(t)) onChange([...tags, t]); setDraft(''); };
  return (
    <div className="nw-in" style={{ height: 'auto', minHeight: 40, display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center', padding: 7 }}>
      {tags.map((t) => (
        <span key={t} className="tag-mono" style={{ background: 'var(--surface-2)', border: '1px solid var(--line)', display: 'inline-flex', alignItems: 'center', gap: 5 }}>
          {t}<button onClick={() => onChange(tags.filter((x) => x !== t))} style={{ color: 'var(--muted)', display: 'grid', placeItems: 'center' }}><Icon name="plus" size={11} style={{ transform: 'rotate(45deg)' }} /></button>
        </span>
      ))}
      <input value={draft} onChange={(e) => setDraft(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ',') { e.preventDefault(); add(); } else if (e.key === 'Backspace' && !draft && tags.length) onChange(tags.slice(0, -1)); }} onBlur={add}
        placeholder={tags.length ? '' : 'Python, أساسيات…'} style={{ flex: 1, minWidth: 80, border: 'none', outline: 'none', background: 'none', fontSize: 13, fontFamily: 'var(--ui)' }} />
    </div>
  );
}

function BuilderStyles() {
  return <style>{`
    .nw-in{height:40px;border:1px solid var(--line-strong);border-radius:10px;padding:0 12px;font-size:13.5px;outline:none;background:var(--surface);font-family:var(--ui);width:100%;transition:.15s;color:var(--ink)}
    .nw-in:focus{border-color:var(--accent);box-shadow:0 0 0 3px var(--accent-soft)}
    textarea.nw-in{height:auto;padding:10px 12px;resize:vertical;line-height:1.6}
    .nw-bare{border:none;outline:none;background:none;font-family:var(--mono);font-size:13px;color:var(--ink)}
    .nw-iconbtn{width:30px;height:30px;border-radius:8px;display:grid;place-items:center;color:var(--muted);transition:.14s}
    .nw-iconbtn:hover{background:var(--surface);color:var(--ink)}
    .nw-iconbtn:disabled{opacity:.3;pointer-events:none}
    .nw-iconbtn.nw-danger:hover{background:#FFEBE3;color:var(--coral)}
    .nw-seg{display:inline-flex;background:var(--surface-2);border:1px solid var(--line);border-radius:10px;padding:3px;gap:3px}
    .nw-seg button{padding:7px 14px;border-radius:7px;font-size:12.5px;font-weight:600;color:var(--muted);transition:.15s}
    .nw-seg button.on{background:var(--surface);color:var(--ink);box-shadow:var(--sh-sm)}
    @keyframes nw-spin{to{transform:rotate(360deg)}} .nw-spin{animation:nw-spin .8s linear infinite}
  `}</style>;
}
