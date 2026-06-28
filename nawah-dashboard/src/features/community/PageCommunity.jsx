/* ===== Community Hub — API-backed ===== */
import React from 'react';
import { Icon } from '@/shared/ui/Icon.jsx';
import { Avatar, LangBadge, Pill } from '@/shared/ui/ui.jsx';
import { PageLoading, PageError } from '@/shared/ui/States.jsx';
import { usePosts, useCreatePost, useToggleLike, useTrendingTopics, useActiveMentors, useToggleFollow, useCurrentUser } from '@/shared/api';

const TABS = [
  { label: 'الكل', type: undefined },
  { label: 'أسئلة', type: 'question' },
  { label: 'نقاشات', type: 'discussion' },
  { label: 'إنجازات', type: 'achievement' },
];
const TYPE_LABEL = { question: 'سؤال', discussion: 'نقاش', achievement: 'إنجاز' };
const TYPE_COLOR = { question: ['#3A9BE0', '#E8F2FB'], discussion: ['#6B53F2', '#EFEBFD'], achievement: ['#12B886', '#E2F6EE'] };

function relTime(iso) {
  const d = new Date(iso).getTime();
  if (Number.isNaN(d)) return '';
  const s = (Date.now() - d) / 1000;
  if (s < 60) return 'الآن';
  if (s < 3600) return `قبل ${Math.floor(s / 60)} د`;
  if (s < 86400) return `قبل ${Math.floor(s / 3600)} س`;
  return `قبل ${Math.floor(s / 86400)} يوم`;
}

export function PageCommunity() {
  const [tabIdx, setTabIdx] = React.useState(0);
  const [draft, setDraft] = React.useState('');
  const q = usePosts(TABS[tabIdx].type);
  const me = useCurrentUser();
  const createPost = useCreatePost();
  const posts = (q.data?.pages ?? []).flatMap((p) => p.items);

  const submitDraft = (e) => {
    if (e.key !== 'Enter' || !draft.trim()) return;
    const title = draft.trim().slice(0, 140);
    createPost.mutate({ type: 'question', title, body: title }, { onSuccess: () => setDraft('') });
  };

  return (
    <div className="page fade-in">
      <div className="page-head" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 20, flexWrap: 'wrap' }}>
        <div>
          <div className="eyebrow" style={{ marginBottom: 8 }}>// مجتمع الحاضنة</div>
          <h1 className="page-title">اسأل، شارك، وتعلّم مع الجميع</h1>
          <p className="page-sub">مكانك لطرح الأسئلة، مشاركة الإنجازات، والنقاش مع آلاف المتعلّمين والموجّهين.</p>
        </div>
        <button className="btn btn-accent" onClick={() => document.getElementById('nw-compose')?.focus()}><Icon name="plus" size={18} /> منشور جديد</button>
      </div>

      <div className="grid" style={{ gridTemplateColumns: '1fr 300px', alignItems: 'start' }}>
        <div>
          <div style={{ display: 'flex', gap: 8, marginBottom: 18 }}>{TABS.map((t, i) => <Pill key={t.label} active={tabIdx === i} onClick={() => setTabIdx(i)}>{t.label}</Pill>)}</div>

          {q.isPending ? <PageLoading label="جارٍ تحميل المنشورات…" />
            : q.isError ? <PageError error={q.error} onRetry={q.refetch} />
            : posts.length === 0 ? <div className="card" style={{ padding: 30, textAlign: 'center', color: 'var(--muted)' }}>لا منشورات بعد</div>
            : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                {posts.map((p) => <PostCard key={p.id} p={p} />)}
                {q.hasNextPage && <button className="btn btn-ghost btn-sm" style={{ alignSelf: 'center' }} onClick={() => q.fetchNextPage()} disabled={q.isFetchingNextPage}>تحميل المزيد</button>}
              </div>
            )}
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 18, position: 'sticky', top: 88 }}>
          {/* compose */}
          <div className="card" style={{ padding: 18 }}>
            <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
              <Avatar initials={me.data?.user?.initials} size={38} color="var(--accent)" />
              <input id="nw-compose" value={draft} onChange={(e) => setDraft(e.target.value)} onKeyDown={submitDraft}
                placeholder="شارك سؤالاً… (Enter للنشر)" style={{ flex: 1, border: '1px solid var(--line)', borderRadius: 20, padding: '9px 14px', fontSize: 13, outline: 'none', background: 'var(--surface-2)' }} />
            </div>
          </div>
          <TrendingTopics />
          <ActiveMentors />
        </div>
      </div>
    </div>
  );
}

function PostCard({ p }) {
  const like = useToggleLike(p.id);
  const [liked, setLiked] = React.useState(p.isLikedByMe);
  const [count, setCount] = React.useState(p.likesCount);
  const isMentor = p.authorRole === 'mentor';

  const onLike = () => {
    like.mutate(liked);
    setLiked((v) => !v);
    setCount((c) => c + (liked ? -1 : 1));
  };
  const tc = TYPE_COLOR[p.type] || TYPE_COLOR.question;

  return (
    <div className="card" style={{ padding: '20px 22px' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 11, marginBottom: 14 }}>
        <Avatar initials={p.authorInitials} size={42} color={isMentor ? '#6B53F2' : 'var(--ink)'} />
        <div style={{ flex: 1 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
            <span style={{ fontWeight: 600, fontSize: 14 }}>{p.authorName}</span>
            {isMentor && <span className="tag-mono" style={{ background: '#EFEBFD', color: '#6B53F2', fontSize: 10 }}>موجّه</span>}
          </div>
          <span style={{ fontSize: 11.5, color: 'var(--muted)' }}>{relTime(p.createdAt)}</span>
        </div>
        <span className="tag-mono" style={{ background: tc[1], color: tc[0] }}>{TYPE_LABEL[p.type]}</span>
        {p.languageCode && <LangBadge lang={p.languageCode} withName={false} />}
      </div>
      <h3 style={{ margin: '0 0 8px', fontSize: 16.5, fontWeight: 700, lineHeight: 1.45, display: 'flex', alignItems: 'center', gap: 8 }}>
        {p.isSolved && <span style={{ color: 'var(--accent)' }} title="تم الحل"><Icon name="checkCircle" size={18} /></span>}
        {p.title}
      </h3>
      <p style={{ margin: '0 0 16px', fontSize: 13.5, color: 'var(--ink-2)', lineHeight: 1.65 }}>{p.body}</p>
      <div style={{ display: 'flex', alignItems: 'center', gap: 6, paddingTop: 14, borderTop: '1px solid var(--line)' }}>
        <button onClick={onLike} className="chip" style={liked ? { color: 'var(--coral)', borderColor: 'var(--coral)' } : {}}>
          <Icon name="heart" size={15} fill={liked ? 'solid' : 'none'} /> {count}
        </button>
        <button className="chip"><Icon name="message" size={15} /> {p.repliesCount} رد</button>
        <button className="chip"><Icon name="link" size={15} /> مشاركة</button>
        <div style={{ flex: 1 }} />
        {p.isSolved && <span className="tag-mono" style={{ background: 'var(--accent-soft)', color: 'var(--accent-ink)' }}>تم الحل ✓</span>}
      </div>
    </div>
  );
}

function TrendingTopics() {
  const q = useTrendingTopics();
  return (
    <div className="card" style={{ padding: '18px 20px' }}>
      <h3 style={{ margin: '0 0 14px', fontSize: 14.5, fontWeight: 700 }}>مواضيع رائجة</h3>
      {q.isPending ? <div style={{ color: 'var(--muted)', fontSize: 13 }}>جارٍ التحميل…</div>
        : q.isError ? <div style={{ color: 'var(--coral)', fontSize: 13 }}>تعذّر التحميل</div>
        : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            {q.data.map((t) => (
              <div key={t.name} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '8px 10px', borderRadius: 9, cursor: 'pointer' }}
                onMouseEnter={(e) => e.currentTarget.style.background = 'var(--surface-2)'} onMouseLeave={(e) => e.currentTarget.style.background = 'none'}>
                <span className="mono" style={{ fontSize: 13, color: 'var(--ink-2)' }}>#{t.name}</span>
                <span className="mono" style={{ fontSize: 11.5, color: 'var(--muted)' }}>{t.postsCount}</span>
              </div>
            ))}
          </div>
        )}
    </div>
  );
}

function ActiveMentors() {
  const q = useActiveMentors();
  return (
    <div className="card" style={{ padding: '18px 20px' }}>
      <h3 style={{ margin: '0 0 14px', fontSize: 14.5, fontWeight: 700 }}>موجّهون نشطون</h3>
      {q.isPending ? <div style={{ color: 'var(--muted)', fontSize: 13 }}>جارٍ التحميل…</div>
        : q.isError ? <div style={{ color: 'var(--coral)', fontSize: 13 }}>تعذّر التحميل</div>
        : q.data.map((m) => <MentorRow key={m.id} m={m} />)}
    </div>
  );
}

function MentorRow({ m }) {
  const follow = useToggleFollow(m.id);
  const [following, setFollowing] = React.useState(m.followedByMe);
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 11, padding: '7px 0' }}>
      <Avatar initials={m.initials} size={36} color={m.color} />
      <div style={{ flex: 1 }}>
        <div style={{ fontSize: 13.5, fontWeight: 600 }}>{m.name}</div>
        <div style={{ fontSize: 11.5, color: 'var(--muted)' }}>{m.answersCount} إجابة</div>
      </div>
      <button className="btn btn-ghost btn-sm" style={{ padding: '5px 12px' }} onClick={() => { follow.mutate(following); setFollowing((v) => !v); }}>
        {following ? 'متابَع' : 'متابعة'}
      </button>
    </div>
  );
}
