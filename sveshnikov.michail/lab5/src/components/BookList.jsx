import React from 'react';
import BookCard from './BookCard.jsx';

const books = [
  {
    id: 1,
    title: 'Посох и шляпа',
    author: 'Терри Пратчетт',
    price: 790,
  },
  {
    id: 2,
    title: 'Цветы для Элджернона',
    author: 'Дэниел Киз',
    price: 950,
  },
  {
    id: 3,
    title: '1984',
    author: 'Джордж Оруэлл',
    price: 650,
  },
  {
    id: 4,
    title: 'Мастер и Маргарита',
    author: 'Михаил Булгаков',
    price: 720,
  },
  {
    id: 5,
    title: 'Преступление и наказание',
    author: 'Фёдор Достоевский',
    price: 580,
  },
  {
    id: 6,
    title: 'Мы',
    author: 'Евгений Замятин',
    price: 490,
  },
];

function BookList() {
  return (
    <section className="book-section">
      <h2>Наши книги</h2>

      <div className="book-list" data-testid="book-list">
        {books.map((book) => (
          <BookCard key={book.id} book={book} />
        ))}
      </div>
    </section>
  );
}

export default BookList;
