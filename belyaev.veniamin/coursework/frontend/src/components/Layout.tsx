import {useEffect} from 'react';
import {Outlet, useLocation} from 'react-router-dom';
import {Footer} from './Footer';
import {Header} from './Header';

export function Layout() {
  const location = useLocation();
  useEffect(() => {
    window.scrollTo({top: 0, behavior: 'auto'});
  }, [location.pathname]);

  return (
    <div className="app-shell">
      <Header />
      <main className="site-main">
        <Outlet />
      </main>
      <Footer />
    </div>
  );
}
