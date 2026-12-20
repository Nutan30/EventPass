import axiosInstance from './axios';

export const checkinApi = {
  checkIn: (ticketCode) => axiosInstance.post('/checkin', { ticketCode }),
};