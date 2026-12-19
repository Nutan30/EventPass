import { formatMoney } from '../utils/formatMoney';

const SeatsBadge = ({ seatsLeft, capacity, status, className = '' }) => {
  const isFull = status === 'full' || seatsLeft <= 0;
  const badgeClass = isFull
    ? 'bg-red-100 text-red-700 border-red-200'
    : 'bg-green-100 text-green-700 border-green-200';

  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-semibold border ${badgeClass} ${className}`}>
      <span>{seatsLeft} / {capacity} seats</span>
      {isFull && <span className="animate-pulse">●</span>}
    </span>
  );
};

export default SeatsBadge;