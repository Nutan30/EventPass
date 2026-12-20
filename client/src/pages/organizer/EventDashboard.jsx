import { useState, useEffect } from 'react';
import { useAuth } from '../../hooks/useAuth';
import { eventsApi } from '../../api/events.api';
import Loader from '../../components/Loader';
import ErrorMessage from '../../components/ErrorMessage';

const EventDashboard = () => {
  const { user } = useAuth();
  const [eventId, setEventId] = useState(null);
  const [stats, setStats] = useState(null);
  const [participants, setParticipants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadStats = async (id) => {
    try {
      const { data } = await eventsApi.getStats(id);
      setStats(data.stats);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load stats');
    }
  };

  const loadParticipants = async (id) => {
    try {
      const { data } = await eventsApi.getParticipants(id);
      setParticipants(data.participants);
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
        if (data.events && data.events.length > 0) {
          setEventId(data.events[0]._id);
          await loadStats(data.events[0]._id);
          await loadParticipants(data.events[0]._id);
        } else {
  const checkedInPercent = stats
    ? Math.round((stats.checkedIn / stats.capacity) * 100)
    : 0;

  return (
    <div className="pt-20 pb-8">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <nav className="bg-primary/10 border-b border-primary/20 pb-4 mb-6">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Event Dashboard</h1>
              <p className="text-sm text-gray-500">
                Manage registrations and check-ins for your events
              </p>
            </div>
            <div className="flex items-center gap-2">
              <a
                href="/organizer/events/new"
                className="text-sm text-primary hover:underline"
              >
                Create Event
              </a>
              <a
                href={`/organizer/events/${eventId}/scanner`}
                className="text-sm text-primary hover:underline"
              >
                Scanner
              </a>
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
            <p className="text-gray-500 text-sm">No participants checked in yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead>
                  <tr>
                    <th className="text-left text-xs font-medium text-gray-500 px-6 py-3 uppercase">
                      Name
                    </th>
                    <th className="text-left text-xs font-medium text-gray-500 px-6 py-3 uppercase">
                      Ticket Code
                    </th>
                    <th className="text-left text-xs font-medium text-gray-500 px-6 py-3 uppercase">
                      Status
                    </th>
                    <th className="text-left text-xs font-medium text-gray-500 px-6 py-3 uppercase">
                      Checked In
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {participants.map((p, idx) => (
                    <tr key={idx} className="hover:bg-gray-50">
                      <td className="text-gray-900 px-6 py-4">
                        {p.name}
                      </td>
                      <td className="text-gray-500 px-6 py-4">
                        <code className="text-xs font-mono break-all">
                          {p.ticketCode}
                        </code>
                      </td>
                      <td className="text-gray-500 px-6 py-4">
                        <span
                          className={`px-2 py-1 rounded text-xs font-medium ${
                            p.status === 'checked_in'
                              ? 'bg-green-100 text-green-700'
                              : p.status === 'cancelled'
                              ? 'bg-red-100 text-red-700'
                              : 'bg-gray-100 text-gray-700'
                          }`}
                        >
                          {p.status}
                        </span>
                      </td>
                      <td className="text-gray-400 px-6 py-4">
                        {p.checkedInAt
                          ? new Date(p.checkedInAt).toLocaleString()
                          : '—'}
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
          setEventId(null);
        }
      } catch (err) {
        setError(err.response?.data?.message || 'Failed to load events');
      }
      setLoading(false);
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
            No events found. Create or organize an event to get started.
          </p>
        </div>
      </div>
    );
  }