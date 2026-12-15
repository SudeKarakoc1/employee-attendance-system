// Sadece girişsiz kullanıcılar için (login, register).
// Girişli kullanıcıyı, geldiği sayfa rolüyle uyumluysa oraya; değilse rol paneline yönlendirir.
// Login/Register sayfaları navigate() çağırmaz; tek yönlendirme noktası burasıdır (yarış durumu önlemi).
// Sahip: Öğrenci 1
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { HOME_BY_ROLE, ROUTES } from '../utils/constants';

export default function GuestRoute() {
  const { isAuthenticated, user, loading } = useAuth();
  const location = useLocation();

  if (loading) return null;

  if (isAuthenticated) {
    const from = location.state?.from?.pathname;
    const roleHome = HOME_BY_ROLE[user?.role];
    const canReturnToFrom =
      typeof from === 'string' &&
      typeof roleHome === 'string' &&
      (from === roleHome || from.startsWith(`${roleHome}/`));
    const target = canReturnToFrom ? from : roleHome ?? ROUTES.LOGIN;

    return <Navigate to={target} replace />;
  }

  return <Outlet />;
}
