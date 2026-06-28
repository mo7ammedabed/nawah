/* ===== Role-locked dashboard shell =====
 * Renders exactly ONE role's dashboard, decided by the authenticated user's role
 * (passed by RoleRouter). No role switching — each role is fully separated.
 */
import React, { useState, useRef } from 'react';
import { Routes, Route, Navigate, useNavigate, useLocation } from 'react-router-dom';
import { Icon, BrandMark } from '@/shared/ui/Icon.jsx';
import { Avatar } from '@/shared/ui/ui.jsx';
import { api, useCurrentUser } from '@/shared/api';
import { clearDemo } from '@/features/auth/demo.js';
import { ErrorBoundary } from '@/shared/ui/ErrorBoundary.jsx';
import { useConfirm } from '@/shared/ui/Confirm.jsx';
import { Breadcrumbs, usePageTitle, useRouteFocus } from '@/app/routing.jsx';
import { MENTOR_NAV, MentorPages } from '@/features/mentor/mentor.jsx';
import { ENTERPRISE_NAV, EnterprisePages } from '@/features/enterprise/enterprise.jsx';
import { ADMIN_NAV, AdminPages } from '@/features/admin/admin.jsx';

const ROLES = {
  mentor: { key: 'mentor', label: 'المُوجّه / المدرب', sub: 'لوحة الموجّه', icon: 'users', nav: MENTOR_NAV, Pages: MentorPages,
    accent: '#6B53F2', fallback: { name: 'د. أحمد الراشد', initials: 'أ', sub: 'موجّه أول · Flutter' } },
  enterprise: { key: 'enterprise', label: 'الشركات / الشركاء', sub: 'بوابة الشركات', icon: 'rocket', nav: ENTERPRISE_NAV, Pages: EnterprisePages,
    accent: '#3A9BE0', fallback: { name: 'مِسار التقنية', initials: 'مـ', sub: 'باقة Enterprise' } },
  admin: { key: 'admin', label: 'مدير النظام', sub: 'لوحة التحكم', icon: 'settings', nav: ADMIN_NAV, Pages: AdminPages,
    accent: '#15141B', fallback: { name: 'مدير النظام', initials: 'ن', sub: 'Super Admin' } },
};

/** Map a backend role → which dashboard shell to mount. */
export function roleKeyFor(role) {
  if (role === 'admin' || role === 'super_admin') return 'admin';
  if (role === 'enterprise') return 'enterprise';
  return 'mentor';
}

export default function App({ role: roleProp }) {
  const me = useCurrentUser();
  const role = ROLES[roleKeyFor(roleProp ?? me.data?.user?.role)] ?? ROLES.mentor;
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [mobileNav, setMobileNav] = useState(false);
  const go = (r) => { setMobileNav(false); navigate('/' + r); window.scrollTo(0, 0); };
  const confirm = useConfirm();
  const logout = async () => { if (await confirm({ title: 'تسجيل الخروج', message: 'هل تريد تسجيل الخروج من حسابك؟', confirmText: 'خروج', danger: true })) { clearDemo(); api.auth.logout(); } };
  const Pages = role.Pages;

  const u = me.data?.user;
  const perms = me.data?.permissions || [];
  const navItems = role.nav.filter((n) => !n.perm || perms.includes(n.perm));
  const userName = u?.name || role.fallback.name;
  const userInitials = u?.initials || role.fallback.initials;

  const active = pathname.split('/').filter(Boolean)[0] || 'dashboard';
  const activeNav = role.nav.find((n) => n.id === active);
  usePageTitle(activeNav ? `${activeNav.label} · ${role.label}` : role.label);
  const crumbs = [role.label, activeNav?.label || 'لوحة التحكم'];
  const mainRef = useRef(null);
  useRouteFocus(mainRef, pathname);

  return (
    <div className="app">
      <a href="#main-content" className="skip-link">تخطٍّ إلى المحتوى</a>
      {mobileNav && <div className="sidebar-backdrop" onClick={() => setMobileNav(false)} />}
      <aside className={`sidebar ${mobileNav ? 'open' : ''}`}>
        <div className="side-brand">
          <BrandMark />
          <div>
            <div className="brand-name">نواة</div>
            <div className="brand-sub" style={{ color: role.accent }}>{role.sub}</div>
          </div>
        </div>
        <nav className="side-nav">
          <div className="nav-label">{role.label}</div>
          {navItems.map((n) => (
            <button key={n.id} className={`nav-item ${active === n.id ? 'active' : ''}`} onClick={() => go(n.id)}>
              <Icon name={n.icon} size={20} />{n.label}
              {n.badge && <span className="badge" style={n.badge === '!' ? { background: '#FFEBE3', color: '#E0492A' } : {}}>{n.badge}</span>}
            </button>
          ))}
        </nav>
        <div className="side-foot">
          <div style={{ display: 'flex', alignItems: 'center', gap: 11, padding: '4px 6px' }}>
            <Avatar initials={userInitials} size={40} color={role.accent} />
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontWeight: 600, fontSize: 13.5, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{userName}</div>
              <div style={{ fontSize: 11, color: 'var(--muted)' }}>{role.fallback.sub}</div>
            </div>
            <button className="icon-btn" style={{ width: 34, height: 34 }} title="تسجيل الخروج" aria-label="تسجيل الخروج" onClick={logout}>
              <Icon name="logout" size={17} />
            </button>
          </div>
        </div>
      </aside>

      <div className="main">
        <header className="topbar">
          <button className="icon-btn hamburger" onClick={() => setMobileNav(true)} aria-label="القائمة">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><line x1="4" y1="7" x2="20" y2="7" /><line x1="4" y1="12" x2="20" y2="12" /><line x1="4" y1="17" x2="20" y2="17" /></svg>
          </button>
          <span className="chip" style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
            <span style={{ width: 20, height: 20, borderRadius: 6, background: role.accent, color: '#fff', display: 'grid', placeItems: 'center' }}>
              <Icon name={role.icon} size={12} />
            </span>
            {role.label}
          </span>
          <div className="searchbox" style={{ maxWidth: '30vw' }}>
            <Icon name="search" size={18} /><input placeholder="بحث…" /><span className="k">⌘K</span>
          </div>
          <div className="top-spacer" />
          <button className="icon-btn" aria-label="الإشعارات"><Icon name="bell" size={20} /><span className="dot" /></button>
          <Avatar initials={userInitials} size={40} color={role.accent} />
        </header>
        <Breadcrumbs items={crumbs} />
        <div id="main-content" tabIndex={-1} ref={mainRef} style={{ flex: 1 }}>
          <ErrorBoundary key={pathname}>
            <Routes>
              <Route path="/" element={<Navigate to="/dashboard" replace />} />
              {role.nav.map((n) => (
                <Route key={n.id} path={`/${n.id}`} element={<Pages route={n.id} go={go} />} />
              ))}
              <Route path="*" element={<Navigate to="/dashboard" replace />} />
            </Routes>
          </ErrorBoundary>
        </div>
      </div>
    </div>
  );
}
