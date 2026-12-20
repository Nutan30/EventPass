import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { eventsApi } from '../api/events.api';
import { registrationsApi } from '../api/registrations.api';
import { formatDateTime } from '../utils/formatDate';
import { formatMoney } from '../utils/formatMoney';
import SeatsBadge from '../components/SeatsBadge';
import Loader from '../components/Loader';
import ErrorMessage from '../components/ErrorMessage';

const EventDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();
  const [event, setEvent] = useState(null);
  const [myRegistration, setMyRegistration] = useState(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState(null);
  const [actionError, setActionError] = useState(null);

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const { data } = await eventsApi.getById(id);
      setEvent(data.data.event);

      if (isAuthenticated) {
        try {
          const { data: regData } = await registrationsApi.getMyRegistrations();
          const active = (regData.data.registrations || []).find(
            (r) =>
              (r.event?._id || r.event) === id &&
              ['pending_payment', 'registered', 'checked_in'].includes(r.status)
          );
          setMyRegistration(active || null);
        } catch {
          setMyRegistration(null);
        }
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load event');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [id, isAuthenticated]);

  const handleRegister = async () => {
    setActionLoading(true);
    setActionError(null);
    try {
      await registrationsApi.register(id);
      await loadData();
    } catch (err) {
      setActionError(err.response?.data?.message || 'Registration failed');
    } finally {
      setActionLoading(false);
    }
  };

  const handleCancel = async () => {
    setActionLoading(true);
    setActionError(null);
    try {
      await registrationsApi.cancelRegistration(id);
      await loadData();
    } catch (err) {
      setActionError(err.response?.data?.message || 'Cancellation failed');
    } finally {
      setActionLoading(false);
    }
  };

  if (loading) return <Loader message="Loading event..." />;
  if (error) return <ErrorMessage message={error} />;
  if (!event) return <ErrorMessage message="Event not found" />;

  const seatsLeft = event.seatsLeft ?? event.capacity - event.seatsTaken;
  const isFull = seatsLeft <= 0;
  const isClosed = new Date(event.registrationDeadline) <= new Date();
  const userId = user?._id || user?.id;
  const createdById = event.createdBy?._id || event.createdBy;
  const isOrganizer = user?.role === 'organizer' && String(createdById) === String(userId);
  const isTeamEvent = event.participationType === 'team';

  return (
    <div className="pt-20 pb-8">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <Link to="/" className="text-sm text-primary hover:underline mb-6 inline-block">
          ← Back to events
        </Link>

        <div className="bg-white rounded-xl border shadow p-6">
          <div className="flex flex-wrap items-start justify-between gap-4 mb-4">
            <div>
              <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
                {event.participationType}
              </span>
              <h1 className="text-2xl font-bold text-gray-900 mt-1">{event.title}</h1>
            </div>
            <SeatsBadge seatsLeft={seatsLeft} capacity={event.capacity} status={event.status} />
          </div>

          <p className="text-gray-700 mb-6 whitespace-pre-line">{event.description}</p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
            <div className="bg-gray-50 rounded-lg border p-4">
              <p className="text-xs font-semibold text-gray-500 uppercase mb-1">Venue</p>
              <p className="text-gray-900 font-medium">{event.venue}</p>
            </div>
            <div className="bg-gray-50 rounded-lg border p-4">
              <p className="text-xs font-semibold text-gray-500 uppercase mb-1">Starts At</p>
              <p className="text-gray-900 font-medium">{formatDateTime(event.startsAt)}</p>
            </div>
            <div className="bg-gray-50 rounded-lg border p-4">
              <p className="text-xs font-semibold text-gray-500 uppercase mb-1">Registration Deadline</p>
              <p className="text-gray-900 font-medium">{formatDateTime(event.registrationDeadline)}</p>
            </div>
            <div className="bg-gray-50 rounded-lg border p-4">
              <p className="text-xs font-semibold text-gray-500 uppercase mb-1">Fee</p>
              <p className="text-gray-900 font-medium">
                {formatMoney(event.fee || 0)}
                {isTeamEvent ? ` (${event.feeType === 'per_team' ? 'per team' : 'per person'})` : ''}
              </p>
            </div>
            {isTeamEvent && (
              <div className="bg-gray-50 rounded-lg border p-4 md:col-span-2">
                <p className="text-xs font-semibold text-gray-500 uppercase mb-1">Team Size</p>
                <p className="text-gray-900 font-medium">
                  {event.minTeamSize}–{event.maxTeamSize} members
                </p>
              </div>
            )}
          </div>

          {actionError && (
            <div className="mb-4">
              <ErrorMessage message={actionError} />
            </div>
          )}

          {isOrganizer ? (
            <div className="flex gap-3 pt-4 border-t">
              <Link
                to={`/organizer/events/${event._id}/edit`}
                className="px-4 py-2 bg-gray-100 text-gray-700 rounded-md font-medium hover:bg-gray-200 transition"
              >
                Edit Event
              </Link>
              <button
                onClick={() => navigate('/organizer/dashboard')}
                className="px-4 py-2 bg-primary text-white rounded-md font-medium hover:bg-primary-dark transition"
              >
                Dashboard
              </button>
            </div>
          ) : (
            <div className="pt-4 border-t">
              {myRegistration ? (
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <p className="text-emerald-700 font-medium">
                      You are registered ({myRegistration.status}).
                    </p>
                    <p className="text-xs font-mono text-gray-500 mt-1">
                      Ticket: {myRegistration.ticketCode}
                    </p>
                  </div>
                  <div className="flex gap-3">
                    <Link
                      to="/my-tickets"
                      className="px-4 py-2 bg-primary text-white rounded-md font-medium hover:bg-primary-dark transition"
                    >
                      View Ticket
                    </Link>
                    {myRegistration.status === 'registered' && !isClosed && (
                      <button
                        onClick={handleCancel}
                        disabled={actionLoading}
                        className="px-4 py-2 bg-red-600 text-white rounded-md font-medium hover:bg-red-700 transition disabled:opacity-50"
                      >
                        Cancel Registration
                      </button>
                    )}
                  </div>
                </div>
              ) : isTeamEvent ? (
                <Link
                  to={`/events/${event._id}/teams`}
                  className="inline-block w-full text-center py-3 bg-primary text-white rounded-lg font-medium hover:bg-primary-dark transition"
                >
                  Manage Team Registration
                </Link>
              ) : isClosed ? (
                <button
                  disabled
                  className="w-full py-3 bg-gray-200 text-gray-500 rounded-lg font-medium cursor-not-allowed"
                >
                  Registration Closed
                </button>
              ) : isFull ? (
                <button
                  disabled
                  className="w-full py-3 bg-red-100 text-red-600 rounded-lg font-medium cursor-not-allowed"
                >
                  Event Full
                </button>
              ) : (
                <button
                  onClick={handleRegister}
                  disabled={actionLoading}
                  className="w-full py-3 bg-primary text-white rounded-lg font-medium hover:bg-primary-dark transition disabled:opacity-50"
                >
                  {actionLoading ? 'Registering...' : 'Register Now'}
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default EventDetail;
