import { lazy, Suspense } from 'react';
import { AppProviders } from './providers/AppProviders';
import { AppRoutes } from './routing/routes';
import { AppShell } from '../shared/ui/AppShell';
import { useTeacherAuth } from '../features/teacher-auth/teacherAuthStore';

const Tori = lazy(() => import('../features/tori').then((module) => ({ default: module.Tori })));

function AuthenticatedShell() {
  const auth = useTeacherAuth();
  const studentId =
    auth.status === 'authenticated' && auth.role === 'student' ? auth.studentId : null;
  return (
    <AppShell studentId={studentId}>
      <AppRoutes />
      <Suspense fallback={null}>
        <Tori
          role={auth.status === 'authenticated' ? auth.role : null}
          key={studentId ?? auth.role ?? 'guest'}
        />
      </Suspense>
    </AppShell>
  );
}

export function App() {
  return (
    <AppProviders>
      <AuthenticatedShell />
    </AppProviders>
  );
}
