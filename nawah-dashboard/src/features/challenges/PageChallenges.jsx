/* ===== Challenges & Hackathons — API-backed ===== */
import React from 'react';
import { Icon } from '@/shared/ui/Icon.jsx';
import { DiffBadge, LangBadge, Pill } from '@/shared/ui/ui.jsx';
import { PageLoading, PageError } from '@/shared/ui/States.jsx';
import { useChallenges, useHackathons, useLeaderboard, useJoinHackathon, useRemindHackathon } from '@/shared/api';
import { LeaderRow } from '@/features/dashboard/PageDashboard.jsx';

const fmtK = (n) => (n >= 1000 ? `${(n / 1000).toFixed(1).replace(/\.0$/, '')}k` : String(n ?? 0));
const DIFF = [
  { label: 'الكل', value: undefined },
  { label: 'سهل', value: 'easy' },
  { label: 'متوسط', value: 'medium' },
  { label: 'صعب', value: 'hard' },
];

export function PageChallenges({ go }) {
  const [diffIdx, setDiffIdx] = React.useState(0);
  const challenges = useChallenges({ difficulty: DIFF[diffIdx].value });
  const hackathons = useHackathons();

  return (
    <div className="page fade-in">
      <div className="page-head">
        <div className="eyebrow" style={{ marginBottom: 8 }}>// التحديات والمسابقات</div>
        <h1 className="page-title">اشحذ مهاراتك بالمنافسة</h1>
        <p className="page-sub">حلّ مسائل برمجية مصنّفة، شارك في الهاكاثونات، وتسلّق لوحة الصدارة.</p>
      </div>

      {/* hackathons */}
      <div className="grid" style={{ gridTemplateColumns: '1fr 1fr', marginBottom: 30 }}>
        {hackathons.isPending ? <PageLoading label="جارٍ تحميل الهاكاثونات…" />
          : hackathons.isError ? <PageError error={hackathons.error} onRetry={hackathons.refetch} />
          : hackathons.data.map((h) => <HackathonCard key={h.id} h={h} />)}
      </div>

      <div className="grid" style={{ gridTemplateColumns: '1fr 320px', alignItems: 'start' }}>
        {/* problems list */}
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16, gap: 12, flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', gap: 8 }}>{DIFF.map((d, i) => <Pill key={d.label} active={diffIdx === i} onClick={() => setDiffIdx(i)}>{d.label}</Pill>)}</div>
            {challenges.data && <span className="mono" style={{ fontSize: 12, color: 'var(--muted)' }}>{challenges.data.length} مسألة</span>}
          </div>
          {challenges.isPending ? <PageLoading label="جارٍ تحميل التحديات…" />
            : challenges.isError ? <PageError error={challenges.error} onRetry={challenges.refetch} />
            : (
              <div className="card" style={{ overflow: 'hidden' }}>
                {challenges.data.map((c, i) => (
                  <button key={c.id} onClick={() => go('lesson', { challengeId: c.id })} style={{ width: '100%', display: 'flex', alignItems: 'center', gap: 14, padding: '15px 18px', textAlign: 'start', borderTop: i ? '1px solid var(--line)' : 'none', background: 'none', cursor: 'pointer' }}
                    onMouseEnter={(e) => e.currentTarget.style.background = 'var(--surface-2)'}
                    onMouseLeave={(e) => e.currentTarget.style.background = 'none'}>
                    <span style={{ width: 36, height: 36, flex: 'none', borderRadius: 10, display: 'grid', placeItems: 'center',
                      background: c.successRatePct > 85 ? 'var(--accent-soft)' : 'var(--surface-2)', color: c.successRatePct > 85 ? 'var(--accent)' : 'var(--muted)' }}>
                      {c.isDaily ? <Icon name="fire" size={18} /> : <Icon name="code" size={18} />}
                    </span>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <span style={{ fontWeight: 600, fontSize: 14.5 }}>{c.title}</span>
                        {c.isDaily && <span className="tag-mono" style={{ background: '#FFF1E8', color: '#E0492A', fontSize: 10 }}>يومي</span>}
                      </div>
                      <div style={{ display: 'flex', gap: 10, marginTop: 5, fontSize: 11.5, color: 'var(--muted)' }}>
                        <span>{c.tag}</span><span className="mono">·</span>
                        <span className="mono"><Icon name="users" size={12} style={{ verticalAlign: -1 }} /> {fmtK(c.solvedCount)}</span>
                        <span className="mono">· نجاح {c.successRatePct}٪</span>
                      </div>
                    </div>
                    <DiffBadge diff={c.difficulty} />
                    <LangBadge lang={c.languageCode} withName={false} />
                    <span className="tag-mono" style={{ background: '#FDF3DD', color: '#B8860B' }}>+{c.xpReward}</span>
                    <Icon name="chevL" size={18} style={{ color: 'var(--muted-2)' }} />
                  </button>
                ))}
              </div>
            )}
        </div>

        {/* leaderboard */}
        <LeaderboardPanel />
      </div>
      <style>{`@keyframes pulse{0%,100%{opacity:1}50%{opacity:.3}}`}</style>
    </div>
  );
}

function HackathonCard({ h }) {
  const join = useJoinHackathon();
  const remind = useRemindHackathon();
  return (
    <div className="card" style={{ padding: 0, overflow: 'hidden', position: 'relative' }}>
      <div style={{ padding: '22px 24px', background: `linear-gradient(120deg, ${h.color}14, transparent)` }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 14 }}>
          <span style={{ width: 46, height: 46, borderRadius: 13, background: h.color, color: '#fff', display: 'grid', placeItems: 'center' }}><Icon name="rocket" size={24} /></span>
          {h.isLive
            ? <span className="tag-mono" style={{ background: '#FFEBE3', color: '#E0492A', display: 'flex', alignItems: 'center', gap: 5 }}><span style={{ width: 7, height: 7, borderRadius: '50%', background: '#E0492A', animation: 'pulse 1.4s infinite' }} /> مباشر الآن</span>
            : <span className="tag-mono" style={{ background: 'var(--surface-2)', color: 'var(--muted)', border: '1px solid var(--line)' }}>يبدأ خلال {h.durationDays} يوم</span>}
        </div>
        <h3 style={{ margin: '0 0 4px', fontSize: 18, fontWeight: 700 }}>{h.title}</h3>
        <p style={{ margin: '0 0 16px', fontSize: 12.5, color: 'var(--muted)' }}>{h.sponsorName}</p>
        <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
          <div><div className="eyebrow">الجائزة</div><div style={{ fontWeight: 700, fontSize: 15, color: h.color }}>{h.prize}</div></div>
          <div><div className="eyebrow">مشاركون</div><div className="mono" style={{ fontWeight: 700, fontSize: 15 }}>{h.participantsCount}</div></div>
          <div style={{ flex: 1 }} />
          {h.isLive
            ? <button className="btn btn-primary btn-sm" disabled={join.isPending || h.joinedByMe} onClick={() => join.mutate(h.id)}>{h.joinedByMe ? 'منضمّ' : 'انضم'}</button>
            : <button className="btn btn-primary btn-sm" disabled={remind.isPending} onClick={() => remind.mutate(h.id)}>ذكّرني</button>}
        </div>
      </div>
    </div>
  );
}

function LeaderboardPanel() {
  const q = useLeaderboard('weekly');
  const rows = (q.data?.pages ?? []).flatMap((p) => p.items);
  return (
    <div className="card" style={{ padding: '20px 22px', position: 'sticky', top: 88 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16 }}>
        <span style={{ color: 'var(--amber)' }}><Icon name="trophy" size={20} /></span>
        <h3 style={{ margin: 0, fontSize: 15.5, fontWeight: 700 }}>لوحة الصدارة الأسبوعية</h3>
      </div>
      {q.isPending ? <div style={{ padding: '20px', textAlign: 'center', color: 'var(--muted)', fontSize: 13 }}>جارٍ التحميل…</div>
        : q.isError ? <PageError error={q.error} onRetry={q.refetch} />
        : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
            {rows.map((r, i) => (
              <React.Fragment key={r.rank}>
                {i > 0 && r.rank - rows[i - 1].rank > 1 && <div style={{ textAlign: 'center', color: 'var(--muted-2)', fontSize: 11, padding: '4px 0' }} className="mono">· · ·</div>}
                <LeaderRow r={r} />
              </React.Fragment>
            ))}
          </div>
        )}
      {q.hasNextPage && <button className="btn btn-ghost btn-sm" style={{ width: '100%', marginTop: 14 }} onClick={() => q.fetchNextPage()} disabled={q.isFetchingNextPage}>الترتيب الكامل</button>}
    </div>
  );
}
