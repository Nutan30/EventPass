import axiosInstance from './axios';

export const teamsApi = {
  createTeam: (eventId, data) => axiosInstance.post(`/events/${eventId}/teams`, data),
  joinTeam: (data) => axiosInstance.post('/teams/join', data),
  leaveTeam: (teamId) => axiosInstance.delete(`/teams/${teamId}/members/me`),
  submitTeam: (teamId) => axiosInstance.post(`/teams/${teamId}/submit`),
};