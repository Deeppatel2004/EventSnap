import api from "./api.js";

export const createEvent = async (eventData) => {
  const { data } = await api.post("/events", eventData);
  return data.event;
};

export const listEvents = async () => {
  const { data } = await api.get("/events");
  return data.events;
};

export const getEvent = async (eventId) => {
  const { data } = await api.get(`/events/${eventId}`);
  return data.event;
};

export const updateEvent = async (eventId, changes) => {
  const { data } = await api.patch(`/events/${eventId}`, changes);
  return data.event;
};

export const deleteEvent = async (eventId) => {
  await api.delete(`/events/${eventId}`);
};

export const createInvitation = async (eventId, options = {}) => {
  const { data } = await api.post(`/events/${eventId}/invitations`, options);
  return data; // { invitation, url, qrCode }
};

export const listInvitations = async (eventId) => {
  const { data } = await api.get(`/events/${eventId}/invitations`);
  return data.invitations;
};

export const revokeInvitation = async (invitationId) => {
  const { data } = await api.delete(`/invitations/${invitationId}`);
  return data.invitation;
};

export const fetchInvitation = async (token) => {
  const { data } = await api.get(`/invitations/${token}`);
  return data; // { role, event }
};