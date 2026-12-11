import {Navigate, Outlet, useLocation} from 'react-router-dom';
import {useAuth} from '../auth';

export function ProtectedRoute() {
  const {user, loading} = useAuth();
  const location = useLocation();
  if (loading) {
    return (
      <div className="page-loader" role="status">
        <span className="spinner" /> Загрузка…
      </div>
    );
  }
  if (!user) {
    return <Navigate to="/login" replace state={{from: location.pathname}} />;
  }
  return <Outlet />;
}
