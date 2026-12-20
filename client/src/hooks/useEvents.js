import { useState, useEffect } from 'react';
import { eventsApi } from '../api/events.api';

export const useEvents = (query = '') => {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let active = true;
    const fetchEvents = async () => {
      setLoading(true);
      setError(null);
      try {
        const params = query.trim() ? { q: query.trim() } : undefined;
        const { data } = await eventsApi.getAll(params);
        if (active) setEvents(data.data.events || []);
      } catch (err) {
        if (active) setError(err.response?.data?.message || 'Failed to load events');
      } finally {
        if (active) setLoading(false);
      }
    };
    fetchEvents();
    return () => {
      active = false;
    };
  }, [query]);

  return { events, loading, error };
};

export const useEvent = (id) => {
  const [event, setEvent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!id) return;
    const load = async () => {
      setLoading(true);
      try {
        const { data } = await eventsApi.getById(id);
        setEvent(data.data.event);
      } catch (err) {
        setError(err.response?.data?.message || 'Failed to load event');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);

  return { event, loading, error };
};

export default { useEvents, useEvent };