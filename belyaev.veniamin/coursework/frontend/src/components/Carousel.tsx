import {useEffect, useState} from 'react';
import type {Good} from '../types';
import {ChevronLeft, ChevronRight} from './Icons';
import {ProductCard} from './ProductCard';

interface CarouselProps {
  items: Good[];
  onSelect: (good: Good) => void;
  label: string;
}

const VISIBLE = 3;

export function Carousel({items, onSelect, label}: CarouselProps) {
  const [start, setStart] = useState(0);
  useEffect(() => setStart(0), [items]);

  if (items.length === 0) {
    return <p className="empty-note">Товары скоро появятся.</p>;
  }

  const visible = Array.from(
    {length: Math.min(VISIBLE, items.length)},
    (_, offset) => {
      return items[(start + offset) % items.length];
    },
  );

  return (
    <div className="carousel" aria-label={label}>
      {items.length > VISIBLE && (
        <button
          className="carousel-arrow carousel-arrow-left"
          type="button"
          aria-label="Предыдущие товары"
          onClick={() =>
            setStart((current) => (current - 1 + items.length) % items.length)
          }
        >
          <ChevronLeft width={28} height={28} />
        </button>
      )}
      <div className="carousel-track">
        {visible.map((good, index) => (
          <ProductCard
            key={`${good.id}-${index}`}
            good={good}
            onOpen={onSelect}
          />
        ))}
      </div>
      {items.length > VISIBLE && (
        <button
          className="carousel-arrow carousel-arrow-right"
          type="button"
          aria-label="Следующие товары"
          onClick={() => setStart((current) => (current + 1) % items.length)}
        >
          <ChevronRight width={28} height={28} />
        </button>
      )}
    </div>
  );
}
