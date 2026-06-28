/* ===== Dashboard — REFERENCE IMPLEMENTATION (API-backed) =====
 *
 * This is the canonical pattern for wiring a page to the backend. Copy it verbatim
 * for the other pages. The four moving parts:
 *
 *   1. Data:   useDashboard() (page payload) + useCurrentUser() (identity).
 *              Identity (name, levelTitle) lives on /me; the dashboard BFF returns
 *              everything else. Pages that show "who am I" pull both.
 *   2. Gate:   useIsAuthenticated() — reactive; flips the moment auth changes.
 *   3. States: not-signed-in → <PageNotice/>, loading → <PageLoading/>, error → <PageError/>.
 *              Render real UI only when `data` is present.
 *   4. Map:    server DTO field names → UI (see the mapping notes inline).
 *
 * NO mock data is imported. Every value comes from the API contract (v1).
 */
import { Icon } from '@/shared/ui/Icon.jsx';
import { LangBadge, DiffBadge, Avatar, ProgressRing, SectionHead, Stat, ActivityBars } from '@/shared/ui/ui.jsx';
import { PageLoading, PageError, PageNotice } from '@/shared/ui/States.jsx';
import { useDashboard, useCurrentUser, useIsAuthenticated } from '@/shared/api';

/* presentation helpers (pure) */
const fmtK = (n) => (n >= 1000 ? `${(n / 1000).toFixed(1).replace(/\.0$/, '')}k` : String(n ?? 0));
const arDay = (iso) => { try { return new Date(iso).toLocaleDateString('ar', { weekday: 'long' }); } catch { return ''; } };

export function PageDashboard({ go }) {
  const authed = useIsAuthenticated();
  const me = useCurrentUser();
  const { data, isPending, isError, error, refetch } = useDashboard();

  // 1) No session (e.g. API not connected / logged out) — clear notice, not a forever spinner.
  if (!authed) {
    return (
      <PageNotice
        icon="user"
        title="سجّل الدخول لعرض لوحتك"
        sub="تتطلب لوحة التحكم جلسة مستخدم نشطة. تأكّد من تشغيل واجهة الـ API (VITE_API_BASE_URL) وتسجيل الدخول."
      />
    );
  }
  // 2) First load
  if (isPending) return <PageLoading label="جارٍ تحميل لوحتك…" />;
  // 3) Error — PageError reads ApiError.detail + .code and offers retry
  if (isError) return <PageError error={error} onRetry={refetch} />;

  // 4) Map DTO → UI
  const { stats, dailyChallenge, weeklyActivity, weeklyDelta, leaderboardPreview, recommendedPaths } = data;
  const cont = data.continue; // `continue` is a reserved word — alias it
  const firstName = (me.data?.user?.name || '').split(' ')[0];
  const levelTitle = me.data?.user?.levelTitle ?? '';
  const ringPct = stats.xpToNext ? Math.round((stats.xp / stats.xpToNext) * 100) : 0;
  const remaining = Math.max(0, stats.xpToNext - stats.xp);
  const bars = weeklyActivity.map((d) => ({ day: arDay(d.date), v: d.lessons })); // {date,lessons} → {day,v}
  const meRow = leaderboardPreview.find((r) => r.isCurrentUser);
  const topRows = leaderboardPreview.filter((r) => !r.isCurrentUser).slice(0, 3);

  return (
    <div className="page fade-in">
      <div className="page-head" style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 20, flexWrap: 'wrap' }}>
        <div>
          <div className="eyebrow" style={{ marginBottom: 8 }}>// أهلاً بعودتك</div>
          <h1 className="page-title">صباح الخير، {firstName} 👋</h1>
          <p className="page-sub">
            أنجزتِ {stats.lessonsThisWeek} دروس هذا الأسبوع — أنتِ متقدّمة على {stats.percentileAhead}٪ من المتعلّمين.
          </p>
        </div>
        <button className="btn btn-accent" onClick={() => go('lesson')} disabled={!cont}>
          <Icon name="play" size={18} /> أكملي درسك
        </button>
      </div>

      {/* stat row */}
      <div className="grid stagger" style={{ gridTemplateColumns: 'repeat(4,1fr)', marginBottom: 22 }}>
        <Stat icon="fire" label="سلسلة الأيام" value={stats.streakDays} sub="يوم" color="#FF6A45" />
        <Stat icon="bolt" label="نقاط الخبرة" value={fmtK(stats.xp)} sub="XP" color="#F5B53D" />
        <Stat icon="trophy" label="ترتيبك العام" value={stats.globalRank ? `#${stats.globalRank}` : '—'} color="#6B53F2" />
        <Stat icon="checkCircle" label="تحديات محلولة" value={stats.challengesSolved} color="#12B886" />
      </div>

      <div className="grid" style={{ gridTemplateColumns: '1fr 340px', alignItems: 'start' }}>
        {/* LEFT */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
          {/* continue learning hero */}
          {cont ? (
            <div className="card fade-in" style={{ padding: 0, overflow: 'hidden', display: 'flex' }}>
              <div style={{ flex: 1, padding: '26px 26px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14 }}>
                  <LangBadge lang={cont.languageCode} />
                  <span className="eyebrow">تابع من حيث توقفت</span>
                </div>
                <h3 style={{ margin: '0 0 6px', fontSize: 21, fontWeight: 700 }}>{cont.lessonTitle}</h3>
                <p style={{ margin: '0 0 18px', color: 'var(--muted)', fontSize: 13.5 }}>
                  {cont.pathTitle} · وحدة {cont.moduleTitle}
                </p>
                <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 18 }}>
                  <div className="progress" style={{ flex: 1 }}><i style={{ width: `${cont.progressPct}%` }} /></div>
                  <span className="mono" style={{ fontSize: 12.5, color: 'var(--muted)', fontWeight: 600 }}>{cont.progressPct}%</span>
                </div>
                <div style={{ display: 'flex', gap: 10 }}>
                  <button className="btn btn-primary" onClick={() => go('lesson')}>
                    <Icon name="play" size={17} /> متابعة · {cont.durationMinutes} د
                  </button>
                  <button className="btn btn-ghost" onClick={() => go('paths')}>عرض المسار</button>
                </div>
              </div>
              <div style={{ width: 200, flex: 'none', background: 'var(--code-bg)', position: 'relative', display: 'grid', placeItems: 'center' }}>
                <div className="mono" style={{ color: 'var(--code-dim)', fontSize: 11, lineHeight: 1.9, padding: 20 }}>
                  <div><span style={{ color: 'var(--code-purple)' }}>class</span> <span style={{ color: 'var(--code-blue)' }}>Counter</span> {'{'}</div>
                  <div>&nbsp;&nbsp;<span style={{ color: 'var(--code-orange)' }}>int</span> count = <span style={{ color: 'var(--code-green)' }}>0</span>;</div>
                  <div>&nbsp;&nbsp;<span style={{ color: 'var(--code-blue)' }}>increment</span>() {'{'}</div>
                  <div>&nbsp;&nbsp;&nbsp;&nbsp;setState(() {'=>'} count++);</div>
                  <div>&nbsp;&nbsp;{'}'}</div>
                  <div>{'}'}<span style={{ color: 'var(--code-green)', animation: 'blink 1s steps(1) infinite' }}>▌</span></div>
                </div>
              </div>
            </div>
          ) : (
            <div className="card" style={{ padding: '26px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16 }}>
              <div>
                <h3 style={{ margin: '0 0 6px', fontSize: 18, fontWeight: 700 }}>ابدأ رحلتك التعليمية</h3>
                <p style={{ margin: 0, color: 'var(--muted)', fontSize: 13.5 }}>اختر مساراً وابدأ أول درس لك اليوم.</p>
              </div>
              <button className="btn btn-accent" onClick={() => go('paths')}><Icon name="path" size={17} /> تصفّح المسارات</button>
            </div>
          )}

          {/* level progress */}
          <div className="card" style={{ padding: '22px 24px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
              <ProgressRing value={ringPct} size={68} stroke={6}>
                <div style={{ textAlign: 'center' }}>
                  <div className="mono" style={{ fontSize: 17, fontWeight: 700 }}>{stats.level}</div>
                </div>
              </ProgressRing>
              <div style={{ flex: 1 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 6 }}>
                  <span style={{ fontWeight: 700, fontSize: 15 }}>
                    المستوى {stats.level}{levelTitle ? ` · ${levelTitle}` : ''}
                  </span>
                  <span className="mono" style={{ fontSize: 12, color: 'var(--muted)' }}>
                    {stats.xp.toLocaleString()} / {stats.xpToNext.toLocaleString()} XP
                  </span>
                </div>
                <div className="progress"><i style={{ width: `${ringPct}%`, background: 'var(--amber)' }} /></div>
                <p style={{ margin: '8px 0 0', fontSize: 12.5, color: 'var(--muted)' }}>
                  تبقّى <b style={{ color: 'var(--ink)' }}>{remaining.toLocaleString()} نقطة</b> للوصول للمستوى {stats.level + 1}
                </p>
              </div>
            </div>
          </div>

          {/* recommended paths */}
          <div>
            <SectionHead mono="// موصى به لك" title="مسارات قد تعجبك" action="كل المسارات" onAction={() => go('paths')} />
            <div className="grid" style={{ gridTemplateColumns: '1fr 1fr' }}>
              {recommendedPaths.slice(0, 2).map((p) => <PathMiniCard key={p.id} p={p} go={go} />)}
            </div>
          </div>
        </div>

        {/* RIGHT */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
          {/* daily challenge */}
          {dailyChallenge && (
            <div className="card" style={{ padding: '20px 22px', position: 'relative', overflow: 'hidden' }}>
              <div style={{ position: 'absolute', inset: 'auto -20px -30px auto', width: 100, height: 100, background: 'radial-gradient(circle,#FF6A4520,transparent 70%)' }} />
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
                <span style={{ color: '#FF6A45' }}><Icon name="fire" size={18} /></span>
                <span className="eyebrow" style={{ color: '#FF6A45' }}>تحدي اليوم</span>
              </div>
              <h3 style={{ margin: '0 0 6px', fontSize: 17, fontWeight: 700 }}>{dailyChallenge.title}</h3>
              <div style={{ display: 'flex', gap: 8, marginBottom: 14 }}>
                <DiffBadge diff={dailyChallenge.difficulty} />
                <LangBadge lang={dailyChallenge.languageCode} />
                <span className="tag-mono" style={{ background: '#FDF3DD', color: '#B8860B' }}>+{dailyChallenge.xpReward} XP</span>
              </div>
              <button className="btn btn-primary" style={{ width: '100%' }} onClick={() => go('lesson')}>ابدأ التحدي</button>
            </div>
          )}

          {/* weekly activity */}
          <div className="card" style={{ padding: '20px 22px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 16 }}>
              <span style={{ fontWeight: 700, fontSize: 14.5 }}>نشاطك هذا الأسبوع</span>
              <span className="mono" style={{ fontSize: 12, color: 'var(--accent-ink)', background: 'var(--accent-soft)', padding: '2px 8px', borderRadius: 20 }}>
                +{weeklyDelta} درس
              </span>
            </div>
            <ActivityBars data={bars} />
          </div>

          {/* leaderboard mini */}
          <div className="card" style={{ padding: '20px 22px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
              <span style={{ fontWeight: 700, fontSize: 14.5 }}>لوحة الصدارة</span>
              <button className="btn-link mono" style={{ fontSize: 11.5, color: 'var(--muted)' }} onClick={() => go('challenges')}>عرض الكل</button>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              {topRows.map((r) => <LeaderRow key={r.rank} r={r} />)}
              {meRow && <>
                <div style={{ height: 1, background: 'var(--line)', margin: '6px 0' }} />
                <LeaderRow key={meRow.rank} r={meRow} />
              </>}
            </div>
          </div>
        </div>
      </div>
      <style>{`@keyframes blink{50%{opacity:0}}`}</style>
    </div>
  );
}

/* LeaderRow — shared with PageChallenges. Tolerates both the API shape
 * (`isCurrentUser`) and the legacy mock shape (`me`) during migration. */
export function LeaderRow({ r }) {
  const isMe = r.isCurrentUser ?? r.me;
  const medal = r.rank <= 3 ? ['#F5B53D', '#B9BEC9', '#CD853F'][r.rank - 1] : null;
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 11, padding: '8px 10px', borderRadius: 10,
      background: isMe ? 'var(--accent-soft)' : 'transparent' }}>
      <span className="mono" style={{ width: 24, textAlign: 'center', fontWeight: 700, fontSize: 13, color: medal || 'var(--muted)' }}>{r.rank}</span>
      <Avatar initials={r.initials} size={32} color={isMe ? 'var(--accent)' : 'var(--ink)'} />
      <span style={{ flex: 1, fontSize: 13.5, fontWeight: isMe ? 700 : 500 }}>{r.name}{isMe && ' (أنتِ)'}</span>
      <span className="mono" style={{ fontSize: 12, color: 'var(--muted)' }}>{(r.xp / 1000).toFixed(1)}k</span>
    </div>
  );
}

/* PathMiniCard — consumes a PathListItem (recommendedPaths).
 * Field map: coursesCount, estimatedHours. `blurb` isn't on PathListItem (see GAP #3),
 * so we fall back to the tags as a one-line description. */
export function PathMiniCard({ p, go }) {
  const desc = p.blurb || (p.tags || []).slice(0, 3).join(' · ');
  return (
    <button className="card" onClick={() => go('paths')} style={{ padding: 18, textAlign: 'start', display: 'flex', flexDirection: 'column', gap: 12, transition: '.16s' }}
      onMouseEnter={(e) => { e.currentTarget.style.transform = 'translateY(-2px)'; e.currentTarget.style.boxShadow = 'var(--sh-md)'; }}
      onMouseLeave={(e) => { e.currentTarget.style.transform = ''; e.currentTarget.style.boxShadow = ''; }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span style={{ width: 42, height: 42, borderRadius: 12, display: 'grid', placeItems: 'center', background: `${p.color}18`, color: p.color }}>
          <Icon name="layers" size={22} />
        </span>
        <span className="chip" style={{ fontSize: 11.5 }}>{p.level}</span>
      </div>
      <div>
        <h4 style={{ margin: '0 0 4px', fontSize: 15.5, fontWeight: 700 }}>{p.title}</h4>
        <p style={{ margin: 0, fontSize: 12.5, color: 'var(--muted)', lineHeight: 1.5 }}>{desc}</p>
      </div>
      <div style={{ display: 'flex', gap: 12, fontSize: 11.5, color: 'var(--muted)', marginTop: 'auto' }} className="mono">
        <span><Icon name="book" size={13} style={{ verticalAlign: -2 }} /> {p.coursesCount} كورس</span>
        <span><Icon name="clock" size={13} style={{ verticalAlign: -2 }} /> {p.estimatedHours}س</span>
        <span><Icon name="star" size={13} style={{ verticalAlign: -2 }} /> {p.rating ?? '—'}</span>
      </div>
    </button>
  );
}
