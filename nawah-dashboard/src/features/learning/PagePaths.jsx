/* ===== Learning Paths (list + detail) — API-backed ===== */
import React from 'react';
import { useParams } from 'react-router-dom';
import { Icon } from '@/shared/ui/Icon.jsx';
import { LangBadge, ProgressRing, SectionHead, Pill } from '@/shared/ui/ui.jsx';
import { PageLoading, PageError } from '@/shared/ui/States.jsx';
import { usePaths, usePath, useEnroll } from '@/shared/api';

const LEVEL_LABEL = { beginner: 'مبتدئ', intermediate: 'متوسط', advanced: 'متقدم' };

// UI filter label → API query params
const FILTERS = [
  { label: 'الكل', filter: undefined, level: undefined },
  { label: 'مسجّل بها', filter: 'enrolled', level: undefined },
  { label: 'مبتدئ', filter: undefined, level: 'beginner' },
  { label: 'متوسط', filter: undefined, level: 'intermediate' },
  { label: 'متقدم', filter: undefined, level: 'advanced' },
];

export function PagePaths({ go }) {
  const { slug } = useParams(); // /paths/:slug → deep-linkable detail
  const [filterIdx, setFilterIdx] = React.useState(0);
  if (slug) return <PathDetail go={go} back={() => go('paths')} slug={slug} />;

  const f = FILTERS[filterIdx];
  const q = usePaths(f.filter, f.level);

  return (
    <div className="page fade-in">
      <div className="page-head">
        <div className="eyebrow" style={{ marginBottom: 8 }}>// المسارات التعليمية</div>
        <h1 className="page-title">اختر مسارك نحو الاحتراف</h1>
        <p className="page-sub">مسارات منظّمة خطوة بخطوة — كل مسار يجمع كورسات وتحديات حتى تتقن المهارة كاملة.</p>
      </div>

      <div style={{ display: 'flex', gap: 9, marginBottom: 22, flexWrap: 'wrap' }}>
        {FILTERS.map((x, i) => <Pill key={x.label} active={filterIdx === i} onClick={() => setFilterIdx(i)}>{x.label}</Pill>)}
      </div>

      {q.isPending ? <PageLoading label="جارٍ تحميل المسارات…" />
        : q.isError ? <PageError error={q.error} onRetry={q.refetch} />
        : (
          <div className="grid stagger" style={{ gridTemplateColumns: 'repeat(3,1fr)' }}>
            {q.data.map((p) => <PathCard key={p.id} p={p} onOpen={() => go('paths', { slug: p.slug })} />)}
          </div>
        )}
    </div>
  );
}

function PathCard({ p, onOpen }) {
  return (
    <div className="card" style={{ padding: 0, overflow: 'hidden', display: 'flex', flexDirection: 'column', cursor: 'pointer', transition: '.18s' }}
      onClick={onOpen}
      onMouseEnter={(e) => { e.currentTarget.style.transform = 'translateY(-3px)'; e.currentTarget.style.boxShadow = 'var(--sh-lg)'; }}
      onMouseLeave={(e) => { e.currentTarget.style.transform = ''; e.currentTarget.style.boxShadow = ''; }}>
      <div style={{ height: 90, background: `linear-gradient(135deg, ${p.color}, ${p.color}CC)`, position: 'relative', display: 'flex', alignItems: 'center', padding: '0 22px' }}>
        <span style={{ width: 48, height: 48, borderRadius: 14, background: 'rgba(255,255,255,.2)', display: 'grid', placeItems: 'center', color: '#fff', backdropFilter: 'blur(4px)' }}>
          <Icon name="layers" size={26} />
        </span>
        <span style={{ position: 'absolute', top: 14, insetInlineEnd: 16 }} className="tag-mono">
          <span style={{ background: 'rgba(255,255,255,.22)', color: '#fff', padding: '4px 9px', borderRadius: 6 }}>{LEVEL_LABEL[p.level] || p.level}</span>
        </span>
        {p.isEnrolled && <span style={{ position: 'absolute', bottom: -1, insetInlineStart: 0, right: 0, height: 4, background: 'rgba(255,255,255,.4)', width: '100%' }}>
          <span style={{ display: 'block', height: '100%', width: `${p.progressPct}%`, background: '#fff' }} />
        </span>}
      </div>
      <div style={{ padding: '18px 22px 20px', flex: 1, display: 'flex', flexDirection: 'column' }}>
        <h3 style={{ margin: '0 0 7px', fontSize: 17, fontWeight: 700 }}>{p.title}</h3>
        {/* TODO(api): PathListItem has no short description; using tags. Add `summary`/`blurb` to GET /paths. */}
        <p style={{ margin: '0 0 14px', fontSize: 13, color: 'var(--muted)', lineHeight: 1.55, flex: 1 }}>{(p.tags || []).join(' · ')}</p>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 16 }}>
          {(p.tags || []).slice(0, 3).map((t) => <span key={t} className="tag-mono" style={{ background: 'var(--surface-2)', color: 'var(--muted)', border: '1px solid var(--line)' }}>{t}</span>)}
        </div>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingTop: 14, borderTop: '1px solid var(--line)' }}>
          <div style={{ display: 'flex', gap: 13, fontSize: 12, color: 'var(--muted)' }} className="mono">
            <span><Icon name="book" size={13} style={{ verticalAlign: -2 }} /> {p.coursesCount}</span>
            <span><Icon name="users" size={13} style={{ verticalAlign: -2 }} /> {p.learnersCount?.toLocaleString()}</span>
            <span style={{ color: 'var(--amber)' }}><Icon name="star" size={13} style={{ verticalAlign: -2 }} fill="solid" /> {p.rating ?? '—'}</span>
          </div>
          {p.isEnrolled
            ? <span className="chip accent" style={{ fontSize: 11.5 }}>{p.progressPct}٪ مكتمل</span>
            : <span style={{ color: p.color, fontWeight: 600, fontSize: 13, display: 'flex', alignItems: 'center', gap: 4 }}>ابدأ <Icon name="arrowL" size={15} /></span>}
        </div>
      </div>
    </div>
  );
}

function PathDetail({ go, back, slug }) {
  const q = usePath(slug);
  const enroll = useEnroll();

  return (
    <div className="page fade-in">
      <button className="btn btn-ghost btn-sm" onClick={back} style={{ marginBottom: 18 }}>
        <Icon name="arrowR" size={16} /> كل المسارات
      </button>

      {q.isPending ? <PageLoading label="جارٍ تحميل المسار…" />
        : q.isError ? <PageError error={q.error} onRetry={q.refetch} />
        : <PathDetailBody d={q.data} go={go} enroll={enroll} slug={slug} />}
    </div>
  );
}

function PathDetailBody({ d, go, enroll, slug }) {
  const totalLessons = d.totals?.lessonsTotal ?? d.modules.reduce((a, m) => a + m.lessonsCount, 0);
  const doneLessons = d.totals?.lessonsDone ?? d.modules.reduce((a, m) => a + m.doneCount, 0);

  return (
    <>
      {/* hero */}
      <div className="card" style={{ padding: 0, overflow: 'hidden', marginBottom: 26 }}>
        <div style={{ padding: '30px 32px', display: 'flex', gap: 26, alignItems: 'center', background: `linear-gradient(120deg, ${d.color}12, transparent)` }}>
          <div style={{ flex: 1 }}>
            <div style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
              <LangBadge lang={d.languageCode} />
              <span className="chip" style={{ fontSize: 11.5 }}>{LEVEL_LABEL[d.level] || d.level}</span>
              <span className="chip" style={{ fontSize: 11.5 }}><Icon name="clock" size={13} /> {d.estimatedHours} ساعة</span>
            </div>
            <h1 style={{ margin: '0 0 8px', fontSize: 28, fontWeight: 700, letterSpacing: '-.02em' }}>{d.title}</h1>
            <p style={{ margin: '0 0 18px', color: 'var(--muted)', fontSize: 14, maxWidth: 560, lineHeight: 1.6 }}>{d.blurb}</p>
            <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
              {d.isEnrolled
                ? <button className="btn btn-accent" onClick={() => go('lesson')}><Icon name="play" size={17} /> متابعة التعلّم</button>
                : <button className="btn btn-accent" disabled={enroll.isPending} onClick={() => enroll.mutate(slug)}>
                    <Icon name="plus" size={17} /> {enroll.isPending ? 'جارٍ التسجيل…' : 'سجّل في المسار'}
                  </button>}
              {/* TODO(api): no client wrapper for GET /paths/{slug}/syllabus.pdf yet */}
              <button className="btn btn-ghost" title="قريباً"><Icon name="download" size={16} /> تحميل المنهج</button>
            </div>
            {enroll.isError && <p style={{ color: 'var(--coral)', fontSize: 12.5, marginTop: 10 }}>{enroll.error?.detail || 'تعذّر التسجيل'}</p>}
          </div>
          <ProgressRing value={d.progressPct} size={118} stroke={9} color={d.color}>
            <div style={{ textAlign: 'center' }}>
              <div className="mono" style={{ fontSize: 30, fontWeight: 700 }}>{d.progressPct}<span style={{ fontSize: 15 }}>٪</span></div>
              <div style={{ fontSize: 11, color: 'var(--muted)' }}>مكتمل</div>
            </div>
          </ProgressRing>
        </div>
        <div style={{ display: 'flex', borderTop: '1px solid var(--line)' }}>
          {[['دروس', `${doneLessons}/${totalLessons}`], ['كورسات', d.coursesCount], ['متعلّمون', d.learnersCount?.toLocaleString()], ['التقييم', d.rating ? `${d.rating} ★` : '—']].map(([l, v], i) => (
            <div key={i} style={{ flex: 1, padding: '16px 20px', borderInlineStart: i ? '1px solid var(--line)' : 'none' }}>
              <div className="mono" style={{ fontSize: 19, fontWeight: 700 }}>{v}</div>
              <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 2 }}>{l}</div>
            </div>
          ))}
        </div>
      </div>

      {/* curriculum */}
      <SectionHead mono="// المنهج" title="وحدات المسار" sub={`${d.modules.length} وحدات · أكملي كل وحدة لفتح التالية`} />
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        {d.modules.map((m) => <ModuleRow key={m.id} m={m} color={d.color} go={go} />)}
      </div>
    </>
  );
}

function ModuleRow({ m, color, go }) {
  const [open, setOpen] = React.useState(!!m.isCurrent);
  const pct = m.lessonsCount ? Math.round(m.doneCount / m.lessonsCount * 100) : 0;
  return (
    <div className="card" style={{ overflow: 'hidden', opacity: m.isLocked ? 0.7 : 1 }}>
      <button onClick={() => !m.isLocked && setOpen((o) => !o)} style={{ width: '100%', display: 'flex', alignItems: 'center', gap: 16, padding: '18px 22px', textAlign: 'start', background: 'none', cursor: m.isLocked ? 'default' : 'pointer' }}>
        <span style={{ width: 44, height: 44, flex: 'none', borderRadius: 12, display: 'grid', placeItems: 'center',
          background: m.isLocked ? 'var(--paper-2)' : pct === 100 ? 'var(--accent-soft)' : color + '18',
          color: m.isLocked ? 'var(--muted-2)' : pct === 100 ? 'var(--accent)' : color }}>
          {m.isLocked ? <Icon name="lock" size={20} /> : pct === 100 ? <Icon name="check" size={22} /> : <span className="mono" style={{ fontWeight: 700 }}>{m.sort}</span>}
        </span>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <h4 style={{ margin: 0, fontSize: 15.5, fontWeight: 700 }}>{m.title}</h4>
            {m.isCurrent && <span className="tag-mono" style={{ background: 'var(--accent-soft)', color: 'var(--accent-ink)' }}>الحالية</span>}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 7 }}>
            <div className="progress" style={{ width: 160 }}><i style={{ width: `${pct}%`, background: m.isLocked ? 'var(--muted-2)' : color }} /></div>
            <span className="mono" style={{ fontSize: 11.5, color: 'var(--muted)' }}>{m.doneCount}/{m.lessonsCount} درس</span>
          </div>
        </div>
        {!m.isLocked && <span style={{ color: 'var(--muted)', transform: open ? 'rotate(180deg)' : 'none', transition: '.2s' }}><Icon name="chevD" size={20} /></span>}
      </button>
      {open && !m.isLocked && (
        <div style={{ borderTop: '1px solid var(--line)', padding: '8px 22px 14px 22px' }}>
          {m.lessons.map((it) => {
            const done = it.status === 'done';
            return (
              <button key={it.id} onClick={() => go('lesson', { lessonId: it.id })} style={{ width: '100%', display: 'flex', alignItems: 'center', gap: 13, padding: '11px 10px', borderRadius: 10, textAlign: 'start', background: it.isCurrent ? 'var(--surface-2)' : 'none', cursor: 'pointer' }}
                onMouseEnter={(e) => e.currentTarget.style.background = 'var(--surface-2)'}
                onMouseLeave={(e) => e.currentTarget.style.background = it.isCurrent ? 'var(--surface-2)' : 'none'}>
                <span style={{ width: 30, height: 30, flex: 'none', borderRadius: 8, display: 'grid', placeItems: 'center',
                  background: done ? 'var(--accent-soft)' : 'var(--paper-2)', color: done ? 'var(--accent)' : 'var(--muted)' }}>
                  {done ? <Icon name="check" size={16} /> : <Icon name={it.type === 'code' ? 'code' : 'play'} size={15} />}
                </span>
                <span style={{ flex: 1, fontSize: 13.5, fontWeight: it.isCurrent ? 600 : 500, color: done ? 'var(--muted)' : 'var(--ink)' }}>{it.title}</span>
                {it.type === 'code' && <span className="tag-mono" style={{ background: 'var(--code-bg)', color: 'var(--code-green)', fontSize: 10 }}>كود</span>}
                <span className="mono" style={{ fontSize: 11.5, color: 'var(--muted-2)', minWidth: 38, textAlign: 'end' }}>{it.durationMinutes} د</span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
