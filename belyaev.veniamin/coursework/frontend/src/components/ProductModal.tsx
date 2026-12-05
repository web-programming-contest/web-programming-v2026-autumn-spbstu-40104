import {useNavigate} from 'react-router-dom';
import {useAuth} from '../auth';
import {useCart} from '../cart';
import {formatPrice} from '../lib/format';
import type {Good} from '../types';
import {CartIcon} from './Icons';
import {Modal} from './Modal';
import {QuantityControl} from './QuantityControl';
import {Rating} from './Rating';

interface ProductModalProps {
  good: Good | null;
  onClose: () => void;
}

export function ProductModal({good, onClose}: ProductModalProps) {
  const {user} = useAuth();
  const {countFor, add, setQuantity} = useCart();
  const navigate = useNavigate();
  if (!good) {
    return null;
  }
  const quantity = countFor(good.id);

  return (
    <Modal
      open
      onClose={onClose}
      title="Карточка товара"
      wide
      className="product-modal"
    >
      <div className="product-modal-grid">
        <div className="product-modal-visual">
          <div className="product-labels product-modal-labels">
            {good.isNew && (
              <span className="product-label label-new">Новинка</span>
            )}
            {good.isHit && <span className="product-label label-hit">Хит</span>}
          </div>
          <img src={good.imageUrl} alt={good.name} />
        </div>
        <div className="product-modal-info">
          <h3 className="product-modal-name">{good.name}</h3>
          <Rating value={good.rating} />
          <p className="product-modal-description">{good.description}</p>
          <h4 className="product-modal-subtitle">Характеристики</h4>
          <dl className="spec-list">
            {Object.entries(good.specs).map(([key, value]) => (
              <div className="spec-row" key={key}>
                <dt>{key}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
          <div className="product-modal-buy">
            <strong className="product-modal-price">
              {formatPrice(good.price)}
            </strong>
            {!user ? (
              <button
                className="button button-primary"
                type="button"
                onClick={() => {
                  onClose();
                  navigate('/login');
                }}
              >
                Войти, чтобы купить
              </button>
            ) : quantity === 0 ? (
              <button
                className="button button-primary"
                type="button"
                onClick={() => add(good.id)}
              >
                <CartIcon width={19} height={19} /> В корзину
              </button>
            ) : (
              <div className="modal-quantity-row">
                <QuantityControl
                  quantity={quantity}
                  onChange={(next) => setQuantity(good.id, next)}
                />
                <span className="in-cart-hint">В корзине {quantity} шт.</span>
              </div>
            )}
          </div>
        </div>
      </div>
    </Modal>
  );
}
