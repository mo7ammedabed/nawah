/* ===== Store & Plans — API-backed ===== */
import React from 'react';
import { Icon } from '@/shared/ui/Icon.jsx';
import { LangBadge, SectionHead } from '@/shared/ui/ui.jsx';
import { PageLoading, PageError } from '@/shared/ui/States.jsx';
import { usePlans, useStoreCourses, useSubscribe, useBuyCourse } from '@/shared/api';

const BADGE_LABEL = { best_seller: 'الأكثر مبيعاً', new: 'جديد', none: null };
const money = (cents, currency = 'usd') => (cents === 0 ? 'مجاناً' : `${currency === 'usd' ? '$' : ''}${Math.round(cents / 100)}`);

export function PageStore({ toast }) {
  const [billing, setBilling] = React.useState('monthly'); // monthly | yearly
  const plans = usePlans(billing);
  const courses = useStoreCourses();
  const subscribe = useSubscribe();
  const courseList = (courses.data?.pages ?? []).flatMap((p) => p.items);

  const onSubscribe = (pl) => {
    if (pl.isCurrent) return;
    subscribe.mutate({ planCode: pl.code, billingCycle: billing }, {
      // Honor a real PSP redirect when present; otherwise (cosmetic mode) 200 + active = immediate success.
      onSuccess: (res) => { if (res?.checkoutUrl) window.location.href = res.checkoutUrl; else toast?.(`تمت ترقيتك إلى باقة ${pl.name}!`); },
      onError: (e) => toast?.(e?.detail || 'تعذّرت الترقية'),
    });
  };

  return (
    <div className="page fade-in">
      <div className="page-head" style={{ textAlign: 'center' }}>
        <div className="eyebrow" style={{ marginBottom: 8 }}>// المتجر والاشتراكات</div>
        <h1 className="page-title">استثمر في مهاراتك</h1>
        <p className="page-sub" style={{ maxWidth: 520, margin: '8px auto 0' }}>اختر الباقة المناسبة لرحلتك، أو اشترِ كورسات احترافية منفصلة متى أردت.</p>
      </div>

      {/* billing toggle */}
      <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 26 }}>
        <div style={{ display: 'flex', background: 'var(--surface)', border: '1px solid var(--line)', borderRadius: 30, padding: 4, gap: 4 }}>
          {[['monthly', 'شهري'], ['yearly', 'سنوي']].map(([val, label]) => (
            <button key={val} onClick={() => setBilling(val)} style={{ padding: '8px 22px', borderRadius: 24, fontSize: 13.5, fontWeight: 600,
              background: billing === val ? 'var(--ink)' : 'none', color: billing === val ? '#fff' : 'var(--muted)', display: 'flex', alignItems: 'center', gap: 7 }}>
              {label}{val === 'yearly' && <span className="tag-mono" style={{ background: 'var(--accent-soft)', color: 'var(--accent-ink)', fontSize: 10 }}>-20٪</span>}
            </button>
          ))}
        </div>
      </div>

      {/* plans */}
      {plans.isPending ? <PageLoading label="جارٍ تحميل الباقات…" />
        : plans.isError ? <PageError error={plans.error} onRetry={plans.refetch} />
        : (
          <div className="grid" style={{ gridTemplateColumns: 'repeat(3,1fr)', marginBottom: 50, alignItems: 'stretch' }}>
            {plans.data.map((pl) => (
              <div key={pl.code} className="card" style={{ padding: '28px 26px', display: 'flex', flexDirection: 'column', position: 'relative',
                border: pl.isPopular ? '2px solid var(--ink)' : '1px solid var(--line)', boxShadow: pl.isPopular ? 'var(--sh-lg)' : 'var(--sh-sm)' }}>
                {pl.isPopular && <span style={{ position: 'absolute', top: -12, insetInlineStart: '50%', transform: 'translateX(50%)', background: 'var(--ink)', color: '#fff', fontSize: 11.5, fontWeight: 600, padding: '5px 14px', borderRadius: 20 }}>الأكثر شيوعاً</span>}
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 6 }}>
                  <h3 style={{ margin: 0, fontSize: 18, fontWeight: 700 }}>{pl.name}</h3>
                  {pl.isCurrent && <span className="chip accent" style={{ fontSize: 11 }}>باقتك</span>}
                </div>
                <p style={{ margin: '0 0 18px', fontSize: 13, color: 'var(--muted)' }}>{pl.tagline}</p>
                <div style={{ display: 'flex', alignItems: 'baseline', gap: 4, marginBottom: 20 }}>
                  <span className="mono" style={{ fontSize: 38, fontWeight: 700, letterSpacing: '-.02em' }}>{money(pl.priceCents, pl.currency)}</span>
                  {pl.priceCents > 0 && <span style={{ fontSize: 13, color: 'var(--muted)' }}>{billing === 'yearly' ? '/شهرياً' : pl.period}</span>}
                </div>
                <button className={pl.isCurrent ? 'btn btn-ghost' : pl.isPopular ? 'btn btn-accent' : 'btn btn-primary'} style={{ width: '100%', marginBottom: 22 }}
                  disabled={pl.isCurrent || subscribe.isPending} onClick={() => onSubscribe(pl)}>
                  {pl.isCurrent ? 'باقتك الحالية' : `الترقية لـ${pl.name}`}
                </button>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  {pl.features.map((f) => (
                    <div key={f} style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 13.5 }}>
                      <span style={{ width: 20, height: 20, flex: 'none', borderRadius: 6, background: 'var(--accent-soft)', color: 'var(--accent)', display: 'grid', placeItems: 'center' }}><Icon name="check" size={14} /></span>
                      {f}
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}

      {/* standalone courses */}
      <SectionHead mono="// كورسات منفصلة" title="كورسات احترافية بشراء لمرة واحدة" sub="اقتنِ المهارة المتقدّمة التي تحتاجها بالضبط" />
      {courses.isPending ? <PageLoading label="جارٍ تحميل الكورسات…" />
        : courses.isError ? <PageError error={courses.error} onRetry={courses.refetch} />
        : (
          <div className="grid" style={{ gridTemplateColumns: 'repeat(4,1fr)' }}>
            {courseList.map((c) => <CourseCard key={c.id} c={c} toast={toast} />)}
          </div>
        )}
    </div>
  );
}

function CourseCard({ c, toast }) {
  const buy = useBuyCourse();
  const badge = BADGE_LABEL[c.badge];
  return (
    <div className="card" style={{ overflow: 'hidden', display: 'flex', flexDirection: 'column', cursor: 'pointer', transition: '.16s' }}
      onMouseEnter={(e) => { e.currentTarget.style.transform = 'translateY(-3px)'; e.currentTarget.style.boxShadow = 'var(--sh-lg)'; }}
      onMouseLeave={(e) => { e.currentTarget.style.transform = ''; e.currentTarget.style.boxShadow = ''; }}>
      <div style={{ height: 88, background: `linear-gradient(135deg,${c.color},${c.color}CC)`, position: 'relative', display: 'grid', placeItems: 'center', color: '#fff' }}>
        <Icon name="play" size={30} fill="solid" />
        {badge && <span style={{ position: 'absolute', top: 12, insetInlineEnd: 12 }} className="tag-mono"><span style={{ background: 'rgba(0,0,0,.25)', color: '#fff', padding: '4px 9px', borderRadius: 6 }}>{badge}</span></span>}
      </div>
      <div style={{ padding: '16px 18px', flex: 1, display: 'flex', flexDirection: 'column' }}>
        <div style={{ marginBottom: 8 }}><LangBadge lang={c.languageCode} /></div>
        <h4 style={{ margin: '0 0 12px', fontSize: 15, fontWeight: 700, flex: 1 }}>{c.title}</h4>
        <div style={{ display: 'flex', gap: 12, fontSize: 11.5, color: 'var(--muted)', marginBottom: 14 }} className="mono">
          <span style={{ color: 'var(--amber)' }}><Icon name="star" size={13} style={{ verticalAlign: -2 }} fill="solid" /> {c.rating}</span>
          <span><Icon name="clock" size={13} style={{ verticalAlign: -2 }} /> {c.hours}س</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 6 }}>
            <span className="mono" style={{ fontWeight: 700, fontSize: 18 }}>{money(c.priceCents, c.currency)}</span>
            {c.oldPriceCents && <span className="mono" style={{ fontSize: 12, color: 'var(--muted-2)', textDecoration: 'line-through' }}>{money(c.oldPriceCents, c.currency)}</span>}
          </div>
          <button className="btn btn-primary btn-sm" style={{ padding: '7px 12px' }} disabled={buy.isPending}
            onClick={() => buy.mutate({ courseId: c.id }, { onSuccess: (res) => { if (res?.checkoutUrl) window.location.href = res.checkoutUrl; else toast?.('تمت إضافة الكورس'); }, onError: (e) => toast?.(e?.detail || 'تعذّر الشراء') })}>
            <Icon name="plus" size={15} />
          </button>
        </div>
      </div>
    </div>
  );
}
