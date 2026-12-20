import { Link } from 'react-router-dom';
import { formatDateTime } from '../utils/formatDate';
import { formatMoney } from '../utils/formatMoney';
import SeatsBadge from './SeatsBadge';

const EventCard = ({ event, onRegister }) => {
  const seatsLeft = event.seatsLeft ?? event.capacity - event.seatsTaken;
  const isFull = seatsLeft <= 0;
  const isClosed = new Date(event.registrationDeadline) < new Date();

  return (
    <div className="bg-white rounded-xl border shadow-sm hover:shadow-md transition p-4">
      <div className="flex justify-between items-start mb-3">
        <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider">
          {event.participationType}
        </span>
        <SeatsBadge seatsLeft={seatsLeft} capacity={event.capacity} status={event.status} />
      </div>
      <Link to={`/events/${event._id}`} className="block mb-2">
        <h3 className="font-bold text-lg text-gray-900 line-clamp-1">{event.title}</h3>
      </Link>
      <p className="text-sm text-gray-600 mb-3 line-clamp-2">{event.description}</p>
      <div className="flex flex-col gap-1.5 text-sm text-gray-700 mb-4">
        <div className="flex items-center gap-2">
          <span className="text-gray-500">📍</span> {event.venue}
        </div>
        <div className="flex items-center gap-2">
          <span className="text-gray-500">📅</span> {formatDateTime(event.startsAt)}
        </div>
        <div className="flex items-center gap-2">
          <span className="text-gray-500">🎫</span> {formatMoney(event.fee || 0)}
        </div>
        <div className="flex items-center gap-2">
          <span className="text-gray-500">👥</span> {event.participationType === 'team' ? `${event.minTeamSize}-${event.maxTeamSize} per team` : 'Individual'}
        </div>
      </div>

      {isClosed ? (
        <button
          disabled
          className="w-full py-2 bg-gray-200 text-gray-500 rounded-md font-medium cursor-not-allowed"
        >
          Registration Closed
        </button>
      ) : isFull ? (
        <button
          disabled
          className="w-full py-2 bg-red-100 text-red-600 rounded-md font-medium cursor-not-allowed"
        >
          Event Full
        </button>
      ) : (
        <button
          onClick={onRegister}
          className="w-full py-2 bg-primary text-white rounded-md font-medium hover:bg-primary-dark transition"
        >
          Register Now
        </button>
      )}
    </div>
  );
};

export default EventCard;