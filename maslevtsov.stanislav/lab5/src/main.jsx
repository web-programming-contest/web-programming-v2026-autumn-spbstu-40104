'use strict';

import React, {StrictMode, useState} from 'react';
import {createRoot} from 'react-dom/client';

import './styles.css';

import {BookList} from './components/BookList';
import {Cart} from './components/Cart';

const books = [
  {id: 1, title: 'a', author: 'ab', price: 500},
  {id: 2, title: 'b', author: 'bc', price: 450},
  {id: 3, title: 'c', author: 'cd', price: 700},
];

function addBookToCart(cart, book) {
  const exists = cart.find((item) => item.id === book.id);

  if (exists) {
    return cart.map((item) =>
      item.id === book.id ? {...item, count: item.count + 1} : item,
    );
  }

  return [...cart, {...book, count: 1}];
}

function changeBookCountInCart(cart, id, amount) {
  return cart
    .map((item) =>
      item.id === id ? {...item, count: item.count + amount} : item,
    )
    .filter((item) => item.count > 0);
}

function removeFromCart(cart, id) {
  return cart.filter((item) => item.id !== id);
}

function calculateTotal(cart) {
  return cart.reduce((sum, item) => sum + item.price * item.count, 0);
}

function App() {
  const [cart, setCart] = useState([]);

  return (
    <main>
      <BookList
        books={books}
        fAddBookToCart={(book) =>
          setCart((oldCart) => addBookToCart(oldCart, book))
        }
      />

      <hr />

      <Cart
        items={cart}
        total={calculateTotal(cart)}
        fChangeBookCountInCart={(id, amount) =>
          setCart((oldCart) => changeBookCountInCart(oldCart, id, amount))
        }
        fRemoveFromCart={(id) =>
          setCart((oldCart) => removeFromCart(oldCart, id))
        }
      />
    </main>
  );
}

const rootElement = document.querySelector('[data-testid="app"]');

if (!rootElement) {
  throw new Error('Корневой элемент приложения не найден.');
}

createRoot(rootElement).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
