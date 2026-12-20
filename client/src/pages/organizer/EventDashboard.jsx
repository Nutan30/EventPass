import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { eventsApi } from '../../api/events.api';
import Loader from '../../components/Loader';
import ErrorMessage from '../../components/ErrorMessage';

const EventDashboard = () => {
  const { user } = useAuth();
  const [events, setEvents] = useState([]);
  const [eventId, setEventId] = useState(null);
  const [stats, setStats] = useState(null);
  const [participants, setParticipants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadStats = async (id) => {
    try {
      const { data } = await eventsApi.getStats(id);
      setStats(data.data.stats);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load stats');
    }
  };

  const loadParticipants = async (id) => {
    try {
      const { data } = await eventsApi.getParticipants(id);
      setParticipants(data.data.participants);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load participants');
    }
  };

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      setError(null);
      try {
        if (!user || user.role !== 'organizer') return;
        const { data } = await eventsApi.getAll();
        const userId = user._id || user.id;
        const ownedEvents = data.data.events.filter((event) => {
          const createdBy = event.createdBy?._id || event.createdBy;
          return String(createdBy) === String(userId);
        });
        if (ownedEvents.length > 0) {
          setEvents(ownedEvents);
          const id = ownedEvents[0]._id;
          setEventId(id);
          await loadStats(id);
          await loadParticipants(id);
        } else {
          setEvents([]);
          setEventId(null);
          setStats(null);
          setParticipants([]);
        }
      } catch (err) {
        setError(err.response?.data?.message || 'Failed to load events');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [user]);

  if (loading) return <Loader message="Loading dashboard..." />;
  if (error) return <ErrorMessage message={error} />;

  if (!eventId) {
    return (
      <div className="pt-20 pb-8">
        <div className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8">
          <h1 className="text-2xl font-bold text-gray-900 mb-6">Organizer Dashboard</h1>
          <p className="text-gray-600 mb-6">
            You haven't created any events yet.
          </p>
          <Link
            to="/organizer/events/new"
            className="inline-block px-4 py-2 bg-primary text-white rounded-md font-medium"
          >
            Create your first event
          </Link>
        </div>
      </div>
    );
  }

  const checkedInPercent = stats && stats.capacity > 0
    ? Math.round((stats.checkedIn / stats.capacity) * 100)
    : 0;

  return (
    <div className="pt-20 pb-8">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <nav className="bg-primary/10 border-b border-primary/20 pb-4 mb-6">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Event Dashboard</h1>
              <p className="text-sm text-gray-500">Manage registrations and check-ins for your events</p>
            </div>
            <div className="flex items-center gap-3">
              {events.length > 1 && (
                <select
                  value={eventId}
                  onChange={async (e) => {
                    const nextId = e.target.value;
                    setEventId(nextId);
                    setError(null);
                    await loadStats(nextId);
                    await loadParticipants(nextId);
                  }}
                  className="px-2 py-1 border rounded-md text-sm bg-white"
                >
                  {events.map((ev) => (
                    <option key={ev._id} value={ev._id}>{ev.title}</option>
                  ))}
                </select>
              )}
              <Link to="/organizer/events/new" className="text-sm text-primary hover:underline">
                Create Event
              </Link>
              <Link to={`/organizer/events/${eventId}/scanner`} className="text-sm text-primary hover:underline">
                Scanner
              </Link>
            </div>
          </div>
        </nav>

        {stats && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
            <div className="bg-white rounded-lg shadow p-4">
              <h3 className="text-sm text-gray-500 mb-1">Registered</h3>
              <p className="text-3xl font-bold text-primary">{stats.registered}</p>
              <p className="text-xs text-gray-400">Total registrations</p>
            </div>
            <div className="bg-white rounded-lg shadow p-4">
              <h3 className="text-sm text-gray-500 mb-1">Checked In</h3>
              <p className="text-3xl font-bold text-green-600">{stats.checkedIn}</p>
              <p className="text-xs text-gray-400">At the gate</p>
            </div>
            <div className="bg-white rounded-lg shadow p-4">
              <h3 className="text-sm text-gray-500 mb-1">Seats Left</h3>
              <p className="text-3xl font-bold">{stats.seatsLeft}</p>
              <p className="text-xs text-gray-400">Remaining capacity</p>
            </div>
            <div className="bg-white rounded-lg shadow p-4">
              <h3 className="text-sm text-gray-500 mb-1">Attendance</h3>
              <p className="text-3xl font-bold">{checkedInPercent}%</p>
              <p className="text-xs text-gray-400">of capacity filled</p>
            </div>
          </div>
        )}

        <div className="bg-white rounded-lg shadow p-6">
          <h2 className="text-xl font-bold text-gray-900 mb-4">Participant Roster</h2>
          {participants.length === 0 ? (
            <p className="text-gray-500 text-sm">No participants registered yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead>
                  <tr>
                    <th className="text-left text-xs font-medium text-gray-500 px-6 py-3 uppercase">Name</th>
                    <th className="text-left text-xs font-medium text-gray-500 px-6 py-3 uppercase">Ticket Code</th>
                    <th className="text-left text-xs font-medium text-gray-500 px-6 py-3 uppercase">Status</th>
                    <th className="text-left text-xs font-medium text-gray-500 px-6 py-3 uppercase">Checked In</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {participants.map((participant) => (
                    <tr key={participant.id} className="hover:bg-gray-50">
                      <td className="text-gray-900 px-6 py-4">{participant.name}</td>
                      <td className="text-gray-500 px-6 py-4">
                        <code className="text-xs font-mono break-all">{participant.ticketCode}</code>
                      </td>
                      <td className="text-gray-500 px-6 py-4">
                        <span
                          className={`px-2 py-1 rounded text-xs font-medium ${
                            participant.status === 'checked_in'
                              ? 'bg-green-100 text-green-700'
                              : participant.status === 'cancelled'
                              ? 'bg-red-100 text-red-700'
                              : 'bg-gray-100 text-gray-700'
                          }`}
                        >
                          {participant.status}
                        </span>
                      </td>
                      <td className="text-gray-400 px-6 py-4">
                        {participant.checkedInAt ? new Date(participant.checkedInAt).toLocaleString() : '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default EventDashboard;
