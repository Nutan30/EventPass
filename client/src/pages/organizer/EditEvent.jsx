import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { eventsApi } from '../../api/events.api';
import Loader from '../../components/Loader';
import ErrorMessage from '../../components/ErrorMessage';

const toDateTimeLocalValue = (value) => {
  if (!value) return '';
  const date = new Date(value);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 16);
};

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
        const event = data.data.event;
        setForm({
          title: event.title,
          description: event.description,
          venue: event.venue,
          startsAt: toDateTimeLocalValue(event.startsAt),
          registrationDeadline: toDateTimeLocalValue(event.registrationDeadline),
          capacity: String(event.capacity),
          participationType: event.participationType,
          minTeamSize: String(event.minTeamSize || ''),
          maxTeamSize: String(event.maxTeamSize || ''),
          fee: String(event.fee || 0),
          feeType: event.feeType || 'per_person',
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
      const eventData = {
        ...form,
        startsAt: new Date(form.startsAt).toISOString(),
        registrationDeadline: new Date(form.registrationDeadline).toISOString(),
        fee: form.fee === '' ? 0 : form.fee,
      };
      if (form.participationType !== 'team' || form.minTeamSize === '') {
        delete eventData.minTeamSize;
      }
      if (form.participationType !== 'team' || form.maxTeamSize === '') {
        delete eventData.maxTeamSize;
      }
      await eventsApi.update(id, eventData);
      navigate(`/events/${id}`);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update event');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <Loader message="Loading event..." />;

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
                <input name="title" required className="w-full px-3 py-2 border rounded-md" value={form.title} onChange={handleChange} />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Venue</label>
                <input name="venue" required className="w-full px-3 py-2 border rounded-md" value={form.venue} onChange={handleChange} />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Starts at (local time)</label>
                <input type="datetime-local" name="startsAt" required className="w-full px-3 py-2 border rounded-md" value={form.startsAt} onChange={handleChange} />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Registration deadline (local time)</label>
                <input type="datetime-local" name="registrationDeadline" required className="w-full px-3 py-2 border rounded-md" value={form.registrationDeadline} onChange={handleChange} />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Capacity</label>
                <input type="number" name="capacity" required min="1" className="w-full px-3 py-2 border rounded-md" value={form.capacity} onChange={handleChange} />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Participation type</label>
                <select name="participationType" className="w-full px-3 py-2 border rounded-md" value={form.participationType} onChange={handleChange}>
                  <option value="individual">Individual</option>
                  <option value="team">Team</option>
                </select>
              </div>
              {form.participationType === 'team' && (
                <>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Min team size</label>
                    <input type="number" name="minTeamSize" min="1" className="w-full px-3 py-2 border rounded-md" value={form.minTeamSize} onChange={handleChange} />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Max team size</label>
                    <input type="number" name="maxTeamSize" min="1" className="w-full px-3 py-2 border rounded-md" value={form.maxTeamSize} onChange={handleChange} />
                  </div>
                </>
              )}
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
              <textarea name="description" rows="4" required className="w-full px-3 py-2 border rounded-md" value={form.description} onChange={handleChange} />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Fee (paise, 0 = free)</label>
              <input type="number" name="fee" min="0" className="w-full px-3 py-2 border rounded-md" value={form.fee} onChange={handleChange} />
            </div>
            <button type="submit" className="w-full py-3 bg-primary text-white rounded-lg font-medium" disabled={saving}>
              Save Changes
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default EditEvent;
