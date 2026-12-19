import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { eventsApi } from '../../api/events.api';
import Loader from '../../components/Loader';
import ErrorMessage from '../../components/ErrorMessage';

const EditEvent = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    title: '',
    description: '',
    venue: '',
    startsAt: '',
    registrationDeadline: '',
    capacity: '',
    participationType: 'individual',
    minTeamSize: '',
    maxTeamSize: '',
    fee: '',
    feeType: 'per_person',
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    const load = async () => {
      try {
        const { data } = await eventsApi.getById(id);
        const e = data.event;
        setForm({
          title: e.title,
          description: e.description,
          venue: e.venue,
          startsAt: e.startsAt ? new Date(e.startsAt).toISOString().slice(0, 16) : '',
          registrationDeadline: e.registrationDeadline
            ? new Date(e.registrationDeadline).toISOString().slice(0, 16)
            : '',
          capacity: String(e.capacity),
          participationType: e.participationType,
          minTeamSize: String(e.minTeamSize || ''),
          maxTeamSize: String(e.maxTeamSize || ''),
          fee: String(e.fee || 0),
          feeType: e.feeType || 'per_person',
        });
      } catch (err) {
        setError(err.response?.data?.message || 'Failed to load event');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      await eventsApi.update(id, form);
      navigate(`/events/${id}`);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update event');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <Loader message="Loading event..." />;
  if (error) return <ErrorMessage message={error} />;

  return (
    <div className="pt-20 pb-8">
      <div className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8">
        <Link to="/organizer/dashboard" className="text-sm text-primary hover:underline mb-6 inline-block">
          ← Back to dashboard
        </Link>

        <div className="bg-white rounded-xl border shadow p-6">
          <h2 className="text-xl font-bold text-gray-900 mb-6">Edit Event</h2>
          {error && <ErrorMessage message={error} />}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Event title</label>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
              <textarea
                name="description"
                rows="4"
                required
                className="w-full px-3 py-2 border rounded-md focus:ring-2 focus:ring-primary outline-none"
                value={form.description}
                onChange={handleChange}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Fee (paise, 0 = free)</label>
              <input
                type="number"
                name="fee"
                min="0"
                className="w-full px-3 py-2 border rounded-md focus:ring-2 focus:ring-primary outline-none"
                value={form.fee}
                onChange={handleChange}
              />
            </div>

            <button
              type="submit"
              className="w-full py-3 bg-primary text-white rounded-lg font-medium hover:bg-primary-dark transition disabled:opacity-50"
              disabled={saving}
            >
              Save Changes
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default EditEvent;
                <input
                  name="title"
                  required
                  className="w-full px-3 py-2 border rounded-md focus:ring-2 focus:ring-primary outline-none"
                  value={form.title}
                  onChange={handleChange}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Venue</label>
                <input
                  name="venue"
                  required
                  className="w-full px-3 py-2 border rounded-md focus:ring-2 focus:ring-primary outline-none"
                  value={form.venue}
                  onChange={handleChange}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Starts at (UTC)</label>
                <input
                  type="datetime-local"
                  name="startsAt"
                  required
                  className="w-full px-3 py-2 border rounded-md focus:ring-2 focus:ring-primary outline-none"
                  value={form.startsAt}
                  onChange={handleChange}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Registration deadline (UTC)</label>
                <input
                  type="datetime-local"
                  name="registrationDeadline"
                  required
                  className="w-full px-3 py-2 border rounded-md focus:ring-2 focus:ring-primary outline-none"
                  value={form.registrationDeadline}
                  onChange={handleChange}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Capacity</label>
                <input
                  type="number"
                  name="capacity"
                  required
                  min="1"
                  className="w-full px-3 py-2 border rounded-md focus:ring-2 focus:ring-primary outline-none"
                  value={form.capacity}
                  onChange={handleChange}
                />
              </div>
              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-1">Participation type</label>
                <select
                  name="participationType"
                  className="w-full px-3 py-2 border rounded-md focus:ring-2 focus:ring-primary outline-none"
                  value={form.participationType}
                  onChange={handleChange}
                >
                  <option value="individual">Individual</option>
                  <option value="team">Team</option>
                </select>
              </div>
            </div>