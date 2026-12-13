'use strict';

import React from 'react';

function CartItem({item, fChangeBookCountInCart, fRemoveFromCart}) {
  return (
    <div className="cart-item" data-testid="cart-item">
      <span>{item.title}</span>
      <span>{item.price} ₽</span>

      <button onClick={() => fChangeBookCountInCart(item.id, -1)}>-</button>

      <span>{item.count}</span>

      <button onClick={() => fChangeBookCountInCart(item.id, 1)}>+</button>

      <button onClick={() => fRemoveFromCart(item.id)}>Удалить</button>
    </div>
  );
}

export function Cart({items, total, fChangeBookCountInCart, fRemoveFromCart}) {
  return (
    <>
      <div data-testid="cart-list" hidden={items.length === 0}>
        {items.map((item) => (
          <CartItem
            key={item.id}
            item={item}
            fChangeBookCountInCart={fChangeBookCountInCart}
            fRemoveFromCart={fRemoveFromCart}
          />
        ))}
      </div>

      <h3>
        Итого: <span data-testid="cart-total">{total} ₽</span>
      </h3>
    </>
  );
}
