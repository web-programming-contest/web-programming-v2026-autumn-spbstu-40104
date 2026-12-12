import React from 'react';

function BookCard({book}) {
  return (
    <article className="book-card">
      <div className="book-cover">
        <span>{book.title[0]}</span>
      </div>

      <div className="book-info">
        <h3>{book.title}</h3>
        <p className="book-author">{book.author}</p>
        <p className="book-price">{book.price} ₽</p>
      </div>
    </article>
  );
}

export default BookCard;
