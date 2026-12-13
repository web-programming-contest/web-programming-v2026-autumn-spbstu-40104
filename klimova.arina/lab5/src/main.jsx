import React from 'react';
import {createRoot} from 'react-dom/client';
import './styles.css';

const books = [
  {id: 1, title: 'Мастер и Маргарита', author: 'Михаил Булгаков', price: 650},
  {id: 2, title: '1984', author: 'Джордж Оруэлл', price: 550},
  {
    id: 3,
    title: 'Маленький принц',
    author: 'Антуан де Сент-Экзюпери',
    price: 400,
  },
];

function BookCard({book, onAdd}) {
  return (
    <article data-testid="book-card">
      <h3>{book.title}</h3>
      <p>{book.author}</p>
      <p>{book.price} ₽</p>
      <button data-testid="cart-add" onClick={() => onAdd(book)}>
        Добавить в корзину
      </button>
    </article>
  );
}

function CartItem({book, onAdd, onRemove}) {
  return (
    <article data-testid="cart-item">
      <h3>{book.title}</h3>
      <p>Количество: {book.quantity}</p>
      <p>Стоимость: {book.price * book.quantity} ₽</p>
      <button onClick={() => onAdd(book)}>+</button>
      <button onClick={() => onRemove(book.id)}>Удалить</button>
    </article>
  );
}

function App() {
  const [cart, setCart] = React.useState([]);

  function addToCart(book) {
    setCart((currentCart) => {
      const existing = currentCart.find((item) => item.id === book.id);

      if (existing) {
        return currentCart.map((item) =>
          item.id === book.id ? {...item, quantity: item.quantity + 1} : item,
        );
      }

      return [...currentCart, {...book, quantity: 1}];
    });
  }

  function removeFromCart(bookId) {
    setCart((currentCart) => currentCart.filter((item) => item.id !== bookId));
  }

  const total = cart.reduce((sum, book) => sum + book.price * book.quantity, 0);

  return (
    <>
      <h1>Книжный магазин</h1>
      <section>
        {books.map((book) => (
          <BookCard key={book.id} book={book} onAdd={addToCart} />
        ))}
      </section>

      <hr />

      <h2>Корзина</h2>
      {cart.length === 0 && <p>Корзина пуста</p>}

      <section data-testid="cart-list">
        {cart.map((book) => (
          <CartItem
            key={book.id}
            book={book}
            onAdd={addToCart}
            onRemove={removeFromCart}
          />
        ))}
      </section>

      <p data-testid="cart-total">Итого: {total} ₽</p>
    </>
  );
}

const rootElement = document.querySelector('[data-testid="app"]');

if (!rootElement) {
  throw new Error('Корневой элемент приложения не найден.');
}

createRoot(rootElement).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
