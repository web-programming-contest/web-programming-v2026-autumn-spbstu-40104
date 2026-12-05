interface QuantityControlProps {
  quantity: number;
  onChange: (next: number) => void;
  compact?: boolean;
  label?: string;
}

export function QuantityControl({
  quantity,
  onChange,
  compact = false,
  label = 'Количество товара',
}: QuantityControlProps) {
  return (
    <div
      className={`quantity-control ${compact ? 'quantity-compact' : ''}`}
      role="group"
      aria-label={label}
    >
      <button
        type="button"
        onClick={() => onChange(quantity - 1)}
        aria-label="Уменьшить количество"
      >
        −
      </button>
      <span className="quantity-value">{quantity}</span>
      <button
        type="button"
        onClick={() => onChange(quantity + 1)}
        disabled={quantity >= 99}
        aria-label="Увеличить количество"
      >
        +
      </button>
    </div>
  );
}
