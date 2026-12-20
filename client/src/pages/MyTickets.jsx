import { useState, useEffect } from 'react';
import { registrationsApi } from '../api/registrations.api';
import TicketCard from '../components/TicketCard';
import Loader from '../components/Loader';
import ErrorMessage from '../components/ErrorMessage';

const MyTickets = () => {
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [actionError, setActionError] = useState(null);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const { data } = await registrationsApi.getMyRegistrations();
        setTickets(data.data.registrations || []);
      } catch (err) {
        setError(err.response?.data?.message || 'Failed to load tickets');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const handleCancel = async (ticketId) => {
    setActionError(null);
    try {
      await registrationsApi.cancelRegistration(
        tickets.find((ticket) => ticket._id === ticketId)?.event?._id
      );
      setTickets((prev) =>
        prev.map((t) =>
          t._id === ticketId
            ? { ...t, status: 'cancelled' }
            : t
        )
      );
    } catch (err) {
      setActionError(err.response?.data?.message || 'Failed to cancel registration');
    }
  };

  if (loading) return <Loader message="Loading your tickets..." />;
  if (error) return <ErrorMessage message={error} />;

  return (
    <div className="pt-20 pb-8">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <h1 className="text-2xl font-bold text-gray-900 mb-6">My Tickets</h1>
        <p className="text-gray-600 mb-8">
          All your event registrations. Show the QR code at check-in.
        </p>

        {actionError && (
          <div className="mb-4">
            <ErrorMessage message={actionError} />
          </div>
        )}

        {tickets.length === 0 ? (
          <div className="text-center py-16 bg-white rounded-xl border shadow-sm p-8">
            <p className="text-gray-500 text-lg">No tickets yet.</p>
            <p className="text-sm text-gray-400 mt-2">Register for an event to get your QR ticket.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {tickets.map((ticket) => (
              <TicketCard
                key={ticket._id}
                ticket={ticket}
                onCancel={() => handleCancel(ticket._id)}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default MyTickets;