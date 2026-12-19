import { useParams, useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { useEvent } from '../hooks/useEvents';
import { formatDateTime } from '../utils/formatDate';
import { formatMoney } from '../utils/formatMoney';
import Loader from '../components/Loader';
import ErrorMessage from '../components/ErrorMessage';

const EventDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();
  const { event, loading, error } = useEvent(id);

  if (loading) return <Loader message="Loading event..." />;
  if (error) return <ErrorMessage message={error} />;
  if (!event) return <ErrorMessage message="Event not found" />;

  const seatsLeft = event.seatsLeft ?? event.capacity - event.seatsTaken;
  const isFull = seatsLeft <= 0;
  const isClosed = new Date(event.registrationDeadline) < new Date();
  const isOrganizer = user && user.role === 'organizer' && event.createdBy === user._id;

  const handleRegister = () => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }
    navigate(`/events/${id}/register`);
  };

  const handleCreateTeam = () => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }
    navigate(`/events/${id}/teams`);
  };

  return (
    <div className="pt-20 pb-8">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <Link to="/" className="text-sm text-primary hover:underline mb-4 inline-block">
          ← Back to events
        </Link>

        <div className="bg-white rounded-xl border shadow p-6 mb-6">
          <div className="flex justify-between items-start mb-4">
            <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider">
              {event.participationType}
            </span>
            <span className={`text-sm font-semibold px-2 py-1 rounded ${
              isFull ? 'bg-red-100 text-red-700' : 'bg-green-100 text-green-700'
            }`}>
              {isFull ? 'Full' : `${seatsLeft} seats left`}
            </span>
          </div>
          <h1 className="text-2xl font-bold text-gray-900 mb-2">{event.title}</h1>
          <p className="text-gray-600 mb-6">{event.description}</p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm text-gray-700 mb-6">
            <div className="flex items-center gap-2">
              <span className="text-gray-500">📍</span> {event.venue}
            </div>
            <div className="flex items-center gap-2">
              <span className="text-gray-500">📅</span> {formatDateTime(event.startsAt)}
            </div>
            <div className="flex items-center gap-2">
              <span className="text-gray-500">⏰</span>
              Registration closes: {formatDateTime(event.registrationDeadline)}
            </div>
            <div className="flex items-center gap-2">
              <span className="text-gray-500">🎫</span> {formatMoney(event.fee || 0)}
            </div>
            <div className="flex items-center gap-2">
              <span className="text-gray-500">👥</span>
              {event.participationType === 'team' ? `${event.minTeamSize}-${event.maxTeamSize} per team` : 'Individual'}
            </div>
          </div>

          {isOrganizer ? (
            <div className="flex gap-3 pt-4 border-t">
              <Link to={`/organizer/events/${event._id}/edit`} className="px-4 py-2 bg-gray-100 text-gray-700 rounded-md font-medium hover:bg-gray-200 transition">
                Edit Event
              </Link>
              <button
                onClick={() => navigate(`/organizer/events/${event._id}`)}
                className="px-4 py-2 bg-primary text-white rounded-md font-medium hover:bg-primary-dark transition"
              >
                Dashboard
              </button>
            </div>
          ) : null}
        </div>

        {isClosed ? (
          <div className="bg-red-50 border border-red-200 rounded-lg p-4 text-center">
            <p className="text-red-700 font-medium">Registration is closed for this event.</p>
          </div>
        ) : isFull ? (
          <div className="bg-red-50 border border-red-200 rounded-lg p-4 text-center">
            <p className="text-red-700 font-medium">This event is full.</p>
          </div>
        ) : (
          <div className="flex gap-3">
            {event.participationType === 'team' ? (
              <button
                onClick={handleCreateTeam}
                className="flex-1 py-3 bg-primary text-white rounded-lg font-medium hover:bg-primary-dark transition"
              >
                Create / Join Team
              </button>
            ) : (
              <button
                onClick={handleRegister}
                className="flex-1 py-3 bg-primary text-white rounded-lg font-medium hover:bg-primary-dark transition"
                disabled={!isAuthenticated}
              >
                {isAuthenticated ? 'Register Now' : 'Login to Register'}
              </button>
            )}
            {!isAuthenticated && (
              <Link to="/login" className="flex-1 py-3 bg-white text-gray-700 border border-gray-300 rounded-lg font-medium hover:bg-gray-50 transition">
                Login
              </Link>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default EventDetail;