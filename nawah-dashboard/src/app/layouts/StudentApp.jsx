/* ===== Student app shell + URL router (API-backed, lazy routes) ===== */
import { useState, useRef, lazy, Suspense } from 'react';
import { Routes, Route, Navigate, useNavigate, useLocation } from 'react-router-dom';
import { Icon, BrandMark } from '@/shared/ui/Icon.jsx';
import { Toast } from '@/shared/ui/ui.jsx';
import { api, useCurrentUser, useUnreadCount, useNotifications, useMarkAllRead, useMarkNotificationRead, useNotificationStream } from '@/shared/api';
import { clearDemo } from '@/features/auth/demo.js';
import { ErrorBoundary } from '@/shared/ui/ErrorBoundary.jsx';
import { useConfirm } from '@/shared/ui/Confirm.jsx';
import { PageLoading } from '@/shared/ui/States.jsx';
import { SearchPalette } from '@/shared/ui/SearchPalette.jsx';
import { Breadcrumbs, usePageTitle, useRouteFocus } from '@/app/routing.jsx';

const PageDashboard = lazy(() => import('@/features/dashboard/PageDashboard.jsx').then(m => ({ default: m.PageDashboard })));
const PagePaths = lazy(() => import('@/features/learning/PagePaths.jsx').then(m => ({ default: m.PagePaths })));
const PageLesson = lazy(() => import('@/features/learning/PageLesson.jsx').then(m => ({ default: m.PageLesson })));
const PageChallenges = lazy(() => import('@/features/challenges/PageChallenges.jsx').then(m => ({ default: m.PageChallenges })));
const PageCommunity = lazy(() => import('@/features/community/PageCommunity.jsx').then(m => ({ default: m.PageCommunity })));
const PageStore = lazy(() => import('@/features/store/PageStore.jsx').then(m => ({ default: m.PageStore })));
const PageProfile = lazy(() => import('@/features/profile/PageProfile.jsx').then(m => ({ default: m.PageProfile })));

const NAV = [
  { id:'dashboard', label:'لوحة التحكم', icon:'dashboard' },
  { id:'paths', label:'المسارات التعليمية', icon:'path' },
  { id:'lesson', label:'محرر الكود', icon:'code' },
  { id:'challenges', label:'التحديات', icon:'trophy' },
  { id:'community', label:'المجتمع', icon:'community' },
];
const NAV2 = [
  { id:'store', label:'المتجر والاشتراكات', icon:'store' },
  { id:'profile', label:'ملفي والشهادات', icon:'certificate' },
];

export default function StudentApp(){
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [notifOpen, setNotifOpen] = useState(false);
  const [mobileNav, setMobileNav] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [toastMsg, setToastMsg] = useState(null);

  // Keep the page-facing go(routeId, params) API, backed by the URL router.
  const go = (id, p)=>{
    setMobileNav(false);
    if(id==='lesson'){
      if(p?.lessonId) return navigate(`/lessons/${p.lessonId}`);
      if(p?.challengeId) return navigate(`/challenges/${p.challengeId}`);
      return navigate('/lesson');
    }
    if(id==='paths' && p?.slug) return navigate(`/paths/${p.slug}`);
    navigate('/'+id);
    window.scrollTo(0,0);
  };
  const toast = (m)=>{ setToastMsg(m); setTimeout(()=>setToastMsg(null), 2600); };
  const confirm = useConfirm();
  const logout = async ()=>{ if(await confirm({ title:'تسجيل الخروج', message:'هل تريد تسجيل الخروج من حسابك؟', confirmText:'خروج', danger:true })){ clearDemo(); api.auth.logout(); } };

  // active sidebar + breadcrumbs + title from the URL
  const seg = pathname.split('/').filter(Boolean);
  const active = (seg[0]==='lessons' ? 'lesson' : seg[0]) || 'dashboard';
  const activeNav = [...NAV, ...NAV2].find(n=>n.id===active);
  usePageTitle(activeNav?.label);
  const crumbs = ['نواة', activeNav?.label || 'لوحة التحكم', ...(seg[1] ? ['تفاصيل'] : [])];

  const me = useCurrentUser();
  const unread = useUnreadCount();
  useNotificationStream();           // keep the unread badge live
  const user = me.data?.user;
  const mainRef = useRef(null);
  useRouteFocus(mainRef, pathname);

  return (
    <div className="app">
      <a href="#main-content" className="skip-link">تخطٍّ إلى المحتوى</a>
      {mobileNav && <div className="sidebar-backdrop" onClick={()=>setMobileNav(false)}/>}
      {/* sidebar */}
      <aside className={`sidebar ${mobileNav?'open':''}`}>
        <div className="side-brand">
          <BrandMark/>
          <div>
            <div className="brand-name">نواة</div>
            <div className="brand-sub">nawah.dev</div>
          </div>
        </div>
        <nav className="side-nav">
          <div className="nav-label">التعلّم</div>
          {NAV.map(n=>(
            <button key={n.id} className={`nav-item ${active===n.id?'active':''}`} onClick={()=>go(n.id)}>
              <Icon name={n.icon} size={20}/>{n.label}
            </button>
          ))}
          <div className="nav-label">حسابي</div>
          {NAV2.map(n=>(
            <button key={n.id} className={`nav-item ${active===n.id?'active':''}`} onClick={()=>go(n.id)}>
              <Icon name={n.icon} size={20}/>{n.label}
            </button>
          ))}
        </nav>
        <div className="side-foot">
          <div className="upsell">
            <div className="glow"/>
            <h4>ارتقِ للاحترافي</h4>
            <p>افتح كل المسارات ومساعد AI وشهادات معتمدة.</p>
            <button className="btn btn-accent btn-sm" style={{width:'100%'}} onClick={()=>go('store')}>الترقية · $15/شهر</button>
          </div>
          <button className="nav-item" onClick={logout} style={{width:'100%', marginTop:10, color:'var(--ink-2)'}}>
            <Icon name="logout" size={20}/>تسجيل الخروج
          </button>
        </div>
      </aside>

      {/* main */}
      <div className="main">
        <header className="topbar">
          <button className="icon-btn hamburger" onClick={()=>setMobileNav(true)} aria-label="القائمة">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><line x1="4" y1="7" x2="20" y2="7"/><line x1="4" y1="12" x2="20" y2="12"/><line x1="4" y1="17" x2="20" y2="17"/></svg>
          </button>
          <button className="searchbox" onClick={()=>setSearchOpen(true)} aria-label="بحث">
            <Icon name="search" size={18}/>
            <span style={{flex:1, textAlign:'start', fontSize:13.5}}>ابحث عن مسار، تحدٍّ، أو سؤال…</span>
            <span className="k">⌘K</span>
          </button>
          <div className="top-spacer"/>
          {user?.streakDays != null && (
            <div className="streak">
              <span className="fire"><Icon name="fire" size={15} style={{color:'#FF6A45'}}/></span>
              {user.streakDays}
            </div>
          )}
          <div style={{position:'relative'}}>
            <button className="icon-btn" onClick={()=>setNotifOpen(o=>!o)} aria-label="الإشعارات">
              <Icon name="bell" size={20}/>{(unread.data?.count ?? 0) > 0 && <span className="dot"/>}
            </button>
            {notifOpen && <NotifPanel unreadCount={unread.data?.count ?? 0}/>}
          </div>
          <button className="avatar" onClick={()=>go('profile')} style={{background:'var(--accent)'}} aria-label="ملفي الشخصي">{user?.initials}</button>
        </header>

        <Breadcrumbs items={crumbs}/>
        <div id="main-content" tabIndex={-1} ref={mainRef} style={{flex:1}}>
          <ErrorBoundary key={pathname}>
            <Suspense fallback={<PageLoading label="جارٍ التحميل…"/>}>
            <Routes>
              <Route path="/" element={<Navigate to="/dashboard" replace/>}/>
              <Route path="/dashboard" element={<PageDashboard go={go}/>}/>
              <Route path="/paths" element={<PagePaths go={go}/>}/>
              <Route path="/paths/:slug" element={<PagePaths go={go}/>}/>
              <Route path="/lesson" element={<PageLesson go={go}/>}/>
              <Route path="/lessons/:lessonId" element={<PageLesson go={go}/>}/>
              <Route path="/challenges" element={<PageChallenges go={go}/>}/>
              <Route path="/challenges/:challengeId" element={<PageLesson go={go}/>}/>
              <Route path="/community" element={<PageCommunity go={go}/>}/>
              <Route path="/store" element={<PageStore go={go} toast={toast}/>}/>
              <Route path="/profile" element={<PageProfile go={go}/>}/>
              <Route path="*" element={<Navigate to="/dashboard" replace/>}/>
            </Routes>
            </Suspense>
          </ErrorBoundary>
        </div>
      </div>

      <Toast show={!!toastMsg}>{toastMsg}</Toast>
      {notifOpen && <div onClick={()=>setNotifOpen(false)} style={{position:'fixed', inset:0, zIndex:25}}/>}
      <SearchPalette open={searchOpen} setOpen={setSearchOpen} go={go}/>
    </div>
  );
}

function NotifPanel({ unreadCount }){
  const q = useNotifications('all');
  const markAll = useMarkAllRead();
  const markRead = useMarkNotificationRead();
  const items = (q.data?.pages ?? []).flatMap(p => p.items);

  return (
    <div className="card" style={{position:'absolute', top:50, insetInlineEnd:0, width:320, zIndex:30, boxShadow:'var(--sh-pop)', padding:0, overflow:'hidden'}}>
      <div style={{padding:'14px 18px', borderBottom:'1px solid var(--line)', display:'flex', justifyContent:'space-between', alignItems:'center'}}>
        <span style={{fontWeight:700, fontSize:14.5}}>الإشعارات</span>
        {unreadCount > 0 && <span className="tag-mono" style={{background:'var(--coral)', color:'#fff'}}>{unreadCount} جديدة</span>}
      </div>

      {q.isPending && <div style={{padding:'22px', textAlign:'center', color:'var(--muted)', fontSize:13}}>جارٍ التحميل…</div>}
      {q.isError && <div style={{padding:'22px', textAlign:'center', color:'var(--coral)', fontSize:13}}>تعذّر تحميل الإشعارات</div>}
      {!q.isPending && !q.isError && items.length===0 && (
        <div style={{padding:'22px', textAlign:'center', color:'var(--muted)', fontSize:13}}>لا إشعارات</div>
      )}

      {items.map((n)=>(
        <div key={n.id} style={{display:'flex', gap:12, padding:'13px 18px', borderTop:'1px solid var(--line)', cursor:'pointer', opacity:n.isRead?0.6:1}}
          onClick={()=>!n.isRead && markRead.mutate(n.id)}
          onMouseEnter={e=>e.currentTarget.style.background='var(--surface-2)'} onMouseLeave={e=>e.currentTarget.style.background='none'}>
          <span style={{width:34, height:34, flex:'none', borderRadius:10, background:(n.color||'#3A9BE0')+'18', color:n.color||'#3A9BE0', display:'grid', placeItems:'center'}}><Icon name={n.icon||'bell'} size={17}/></span>
          <div style={{flex:1}}>
            <p style={{margin:0, fontSize:13, lineHeight:1.5, color:'var(--ink-2)'}}>{n.text}</p>
            <span className="mono" style={{fontSize:10.5, color:'var(--muted)'}}>{n.createdAt}</span>
          </div>
        </div>
      ))}

      {items.length>0 && (
        <button className="btn-link" onClick={()=>markAll.mutate()} style={{width:'100%', padding:'12px', fontSize:13, fontWeight:600, color:'var(--accent-ink)', borderTop:'1px solid var(--line)'}}>
          تعليم الكل كمقروء
        </button>
      )}
    </div>
  );
}
