/* ===== Role router — separates dashboards by role + lazy-loads each app bundle ===== */
import { lazy, Suspense } from 'react';
import { useCurrentUser } from '@/shared/api';
import { PageLoading, PageError } from '@/shared/ui/States.jsx';

// Code-split: a student never downloads the role-dashboards bundle, and vice-versa.
const StudentApp = lazy(() => import('@/app/layouts/StudentApp.jsx'));
const RoleApp = lazy(() => import('@/app/layouts/RoleApp.jsx'));

export default function RoleRouter() {
  const { data, isPending, isError, error, refetch } = useCurrentUser();

  if (isPending) return <PageLoading label="جارٍ تجهيز لوحتك…" />;
  if (isError || !data) return <PageError error={error} onRetry={refetch} />;

  const role = data.user.role;
  return (
    <Suspense fallback={<PageLoading label="جارٍ التحميل…" />}>
      {role === 'student' ? <StudentApp /> : <RoleApp role={role} />}
    </Suspense>
  );
}
