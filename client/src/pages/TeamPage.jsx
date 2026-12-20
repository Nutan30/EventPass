
import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { eventsApi } from '../api/events.api';
import { teamsApi } from '../api/teams.api';
import Loader from '../components/Loader';
import ErrorMessage from '../components/ErrorMessage';

const TeamPage = () => {
  const { id: eventId } = useParams();
  const { user } = useAuth();
  const [event, setEvent] = useState(null);
  const [team, setTeam] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [actionError, setActionError] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [inviteCodeInput, setInviteCodeInput] = useState('');
  const [teamNameInput, setTeamNameInput] = useState('');

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const { data: eventData } = await eventsApi.getById(eventId);
        const loadedEvent = eventData.data.event;
        setEvent(loadedEvent);

        // Also load team data on mount so reloading preserves the team view
        if (loadedEvent && loadedEvent._id) {
          try {
            const { data: teamData } = await teamsApi.getMyTeam(loadedEvent._id);
            setTeam(teamData.data.team || null);
          } catch (e) {
            setTeam(null);
          }
        }
      } catch (err) {
        setError(err.response?.data?.message || 'Failed to load event');
      }
      setLoading(false);
    };

    load();
  }, [eventId]);

  const handleCreateTeam = async (e) => {
    e.preventDefault();
    setActionLoading(true);
    setActionError(null);

    try {
      const { data } = await teamsApi.createTeam(eventId, { name: teamNameInput });
      setTeam(data.data.team);
      setTeamNameInput('');
    } catch (err) {
      setActionError(err.response?.data?.message || 'Failed to create team');
    } finally {
      setActionLoading(false);
    }
  };

  const handleJoinTeam = async (e) => {
    e.preventDefault();
    setActionLoading(true);
    setActionError(null);

    try {
      const { data } = await teamsApi.joinTeam({ inviteCode: inviteCodeInput });
      setTeam(data.data.team);
      setInviteCodeInput('');
    } catch (err) {
      setActionError(err.response?.data?.message || 'Failed to join team');
    } finally {
      setActionLoading(false);
    }
  };

  const handleLeaveTeam = async () => {
    setActionLoading(true);
    setActionError(null);

    try {
      await teamsApi.leaveTeam(team._id);
      setTeam(null);
    } catch (err) {
      setActionError(err.response?.data?.message || 'Failed to leave team');
    } finally {
      setActionLoading(false);
    }
  };

  const handleSubmitTeam = async () => {
    setActionLoading(true);
    setActionError(null);

    try {
      await teamsApi.submitTeam(team._id);
      setTeam((prev) => (prev ? { ...prev, status: 'registered' } : prev));
    } catch (err) {
      setActionError(err.response?.data?.message || 'Failed to submit team');
    } finally {
      setActionLoading(false);
    }
  };

  if (loading) return <Loader message="Loading team..." />;
  if (error) return <ErrorMessage message={error} />;
  if (!event) return <ErrorMessage message="Event not found" />;

  const userId = user?._id || user?.id;
  const isLeader = team && userId && String(team.leader) === String(userId);
  const isDraft = team && team.status === 'draft';
  const canSubmit = isLeader && isDraft && team.members.length >= event.minTeamSize;

  return (
    <div className="pt-20 pb-8">
      <div className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8">
        <Link to={`/events/${eventId}`} className="text-sm text-primary hover:underline mb-6 inline-block">
          ← Back to event
        </Link>

        <div className="bg-white rounded-xl border shadow p-6">
          <h2 className="text-xl font-bold text-gray-900 mb-6">Team Registration</h2>

          <p className="text-gray-600 mb-6">
            {event.participationType === 'team'
              ? `Team size: ${event.minTeamSize}-${event.maxTeamSize} members`
              : 'This event does not accept team registrations.'}
          </p>

          {actionError && (
            <div className="mb-4">
              <ErrorMessage message={actionError} />
            </div>
          )}

          {!team ? (
            <>
              <div className="mb-6">
                <h3 className="font-semibold text-gray-900 mb-3">Create a Team</h3>

                <form onSubmit={handleCreateTeam} className="space-y-3">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Team name
                    </label>

                    <input
                      name="name"
                      required
                      className="w-full px-3 py-2 border rounded-md focus:ring-2 focus:ring-primary outline-none"
                      value={teamNameInput}
                      onChange={(e) => setTeamNameInput(e.target.value)}
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={actionLoading}
                    className="w-full py-2 bg-primary text-white rounded-md font-medium hover:bg-primary-dark transition disabled:opacity-50"
                  >
                    Create Team
                  </button>
                </form>
              </div>

              <div className="pt-6 border-t">
                <h3 className="font-semibold text-gray-900 mb-3">Join a Team</h3>

                <form onSubmit={handleJoinTeam} className="space-y-3">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Invite code
                    </label>

                    <input
                      name="inviteCode"
                      required
                      className="w-full px-3 py-2 border rounded-md focus:ring-2 focus:ring-primary outline-none"
                      value={inviteCodeInput}
                      onChange={(e) => setInviteCodeInput(e.target.value)}
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={actionLoading}
                    className="w-full py-2 bg-primary text-white rounded-md font-medium hover:bg-primary-dark transition disabled:opacity-50"
                  >
                    Join Team
                  </button>
                </form>
              </div>
            </>
          ) : (
            <>
              <div className="mb-6">
                <h3 className="font-semibold text-gray-900 mb-3">Your Team</h3>

                <p className="text-sm text-gray-600 mb-1">Name: {team.name}</p>

                <p className="text-sm text-gray-600 mb-1">
                  Status: <span className={`font-medium ${team.status === 'registered' ? 'text-green-600' : 'text-yellow-600'}`}>{team.status}</span>
                </p>

                <p className="text-sm text-gray-600 mb-1">
                  Members: {team.members.length}/{event.maxTeamSize}
                </p>

                <p className="text-sm text-gray-600 mb-4">
                  Invite code: <code className="bg-gray-100 px-1.5 py-0.5 rounded font-mono">{team.inviteCode}</code>
                </p>

                <div className="space-y-2">
                  {team.members.map((member, idx) => (
                    <div key={member.user.toString()} className="flex items-center justify-between p-2 bg-gray-50 rounded">
                      <span className="text-sm text-gray-700">
                        {member.user.toString() === team.leader.toString() ? '(Leader) ' : ''}
                        Member {idx + 1}
                      </span>

                      {String(member.user) === String(userId) && isDraft && (
                        <button
                          onClick={handleLeaveTeam}
                          className="text-sm text-red-600 hover:underline"
                          disabled={actionLoading}
                        >
                          Leave
                        </button>
                      )}
                    </div>
                  ))}
                </div>

                {isLeader && isDraft && (
                  <div className="mt-4">
                    {canSubmit ? (
                      <button
                        onClick={handleSubmitTeam}
                        disabled={actionLoading}
                        className="w-full py-2 bg-primary text-white rounded-md font-medium hover:bg-primary-dark transition disabled:opacity-50"
                      >
                        Submit Team Registration
                      </button>
                    ) : (
                      <button
                        disabled
                        className="w-full py-2 bg-gray-200 text-gray-500 rounded-md font-medium cursor-not-allowed"
                      >
                        Need at least {event.minTeamSize} members to submit
                      </button>
                    )}
                  </div>
                )}

                {!isLeader && isDraft && (
                  <button
                    onClick={handleLeaveTeam}
                    className="mt-3 w-full py-2 bg-red-100 text-red-600 rounded-md font-medium hover:bg-red-200 transition disabled:opacity-50"
                    disabled={actionLoading}
                  >
                    Leave Team
                  </button>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default TeamPage;
