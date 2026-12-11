import {useNavigate} from 'react-router-dom';
import {useAuth} from '../auth';
import {useCart} from '../cart';
import {formatPrice} from '../lib/format';
import type {Good} from '../types';
import {Rating} from './Rating';
import {QuantityControl} from './QuantityControl';
import {CartIcon} from './Icons';

interface ProductCardProps {
  good: Good;
  onOpen: (good: Good) => void;
  showCart?: boolean;
}

export function ProductCard({good, onOpen, showCart = true}: ProductCardProps) {
  const {user} = useAuth();
  const {countFor, add, setQuantity} = useCart();
  const navigate = useNavigate();
  const quantity = countFor(good.id);

  function handleAdd(event: React.MouseEvent) {
    event.stopPropagation();
    if (!user) {
      navigate('/login');
      return;
    }
    add(good.id);
  }

  function handleQuantity(next: number) {
    setQuantity(good.id, next);
  }

  return (
    <article
      className="product-card"
      tabIndex={0}
      role="button"
      aria-label={`Открыть карточку товара ${good.name}`}
      onClick={() => onOpen(good)}
      onKeyDown={(event) => {
        if (event.target !== event.currentTarget) {
          return;
        }
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          onOpen(good);
        }
      }}
    >
      <div className="product-labels">
        {good.isNew && <span className="product-label label-new">Новинка</span>}
        {good.isHit && <span className="product-label label-hit">Хит</span>}
      </div>
      <div className="product-image-wrap">
        <img
          className="product-image"
          src={good.imageUrl}
          alt={good.name}
          loading="lazy"
        />
      </div>
      <div className="product-price">{formatPrice(good.price)}</div>
      <h3 className="product-name">{good.name}</h3>
      <Rating value={good.rating} />
      {showCart && (
        <div
          className="product-actions"
          onClick={(event) => event.stopPropagation()}
        >
          {quantity === 0 ? (
            <button
              className="button button-primary product-add"
              type="button"
              onClick={handleAdd}
            >
              {user ? 'В корзину' : 'Войти и купить'}
            </button>
          ) : (
            <div className="product-in-cart">
              <QuantityControl
                quantity={quantity}
                onChange={handleQuantity}
                compact
              />
              <span className="product-cart-note">
                <CartIcon width={16} height={16} /> В корзине
              </span>
            </div>
          )}
        </div>
      )}
    </article>
  );
}
