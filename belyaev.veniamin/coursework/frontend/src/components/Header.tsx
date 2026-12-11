import {useState} from 'react';
import {NavLink, useLocation, useNavigate} from 'react-router-dom';
import {useAuth} from '../auth';
import {useCart} from '../cart';
import {classNames} from '../lib/format';
import {CartIcon, UserIcon} from './Icons';
import {Logo} from './Logo';
import {Modal} from './Modal';

export function Header() {
  const {user, logout} = useAuth();
  const {totalCount} = useCart();
  const navigate = useNavigate();
  const location = useLocation();
  const [busy, setBusy] = useState(false);
  const [logoutError, setLogoutError] = useState('');

  async function handleLogout() {
    setBusy(true);
    try {
      await logout();
      navigate('/', {replace: true});
    } catch {
      setLogoutError('Не удалось завершить сеанс. Попробуйте ещё раз.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <header className="site-header">
      <div className="container header-inner">
        <Logo />
        <nav className="main-nav" aria-label="Основная навигация">
          <NavLink
            to="/catalog"
            className={({isActive}) =>
              classNames(
                'nav-link',
                'nav-link-catalog',
                (isActive || location.pathname.startsWith('/catalog')) &&
                  'is-active',
              )
            }
          >
            <img
              src="/assets/icons/catalog.svg"
              alt=""
              width="17"
              height="17"
            />
            <span className="nav-label">Каталог</span>
          </NavLink>

          {user ? (
            <>
              <NavLink
                to="/cart"
                className={({isActive}) =>
                  classNames(
                    'nav-link',
                    'nav-link-cart',
                    (isActive ||
                      location.pathname.startsWith('/cart') ||
                      location.pathname.startsWith('/orders')) &&
                      'is-active',
                  )
                }
                aria-label={`Корзина${totalCount ? `, товаров: ${totalCount}` : ''}`}
              >
                <CartIcon width={21} height={21} />
                <span className="nav-label cart-label">Корзина</span>
                {totalCount > 0 && (
                  <span className="cart-badge">{totalCount}</span>
                )}
              </NavLink>
              <span className="header-divider" aria-hidden="true" />
              <button
                className="nav-link nav-button"
                type="button"
                onClick={handleLogout}
                disabled={busy}
              >
                <UserIcon width={18} height={18} />
                <span className="nav-label">{busy ? 'Выходим…' : 'Выйти'}</span>
              </button>
            </>
          ) : (
            <NavLink className="nav-link nav-login" to="/login">
              <UserIcon width={18} height={18} />
              <span className="nav-label">Войти</span>
            </NavLink>
          )}
        </nav>
      </div>
      <Modal
        open={Boolean(logoutError)}
        onClose={() => setLogoutError('')}
        title="Не удалось выйти"
      >
        <p className="modal-message">{logoutError}</p>
        <button
          className="button button-primary"
          type="button"
          onClick={() => setLogoutError('')}
        >
          Понятно
        </button>
      </Modal>
    </header>
  );
}
