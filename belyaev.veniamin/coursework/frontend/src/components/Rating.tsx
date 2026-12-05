import {StarIcon} from './Icons';

export function Rating({value}: {value: number}) {
  const label = Number.isInteger(value)
    ? String(value)
    : value.toFixed(1).replace('.', ',');
  return (
    <span className="rating" aria-label={`Рейтинг ${label} из 5`}>
      <StarIcon width={15} height={15} />
      <span>{label}</span>
    </span>
  );
}
