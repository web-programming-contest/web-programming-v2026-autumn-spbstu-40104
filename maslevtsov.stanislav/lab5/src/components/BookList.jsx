'use strict';

import React from 'react';

function BookCard({book, fAddBookToCart}) {
  return (
    <div className="book" data-testid="book-card">
      <h3>{book.title}</h3>
      <p>{book.author}</p>
      <p>{book.price} ₽</p>

      <button data-testid="cart-add" onClick={() => fAddBookToCart(book)}>
        Добавить в корзину
      </button>
    </div>
  );
}

export function BookList({books, fAddBookToCart}) {
  return (
    <div className="books">
      {books.map((book) => (
        <BookCard key={book.id} book={book} fAddBookToCart={fAddBookToCart} />
      ))}
    </div>
  );
}
