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

export const uploadPhotos = async (eventId, files, { inviteToken, guestName } = {}) => {
  const form = new FormData();
  files.forEach((f) => form.append("photos", f));
  if (guestName) form.append("guestName", guestName);

  const headers = {};
  if (inviteToken) headers["x-invite-token"] = inviteToken;

  const { data } = await api.post(`/events/${eventId}/photos`, form, { headers });
  return data.photos;
};

export const listPhotos = async (eventId, { page = 1, inviteToken, status } = {}) => {
  const headers = inviteToken ? { "x-invite-token": inviteToken } : {};
  const params = { page, limit: 20 };
  if (status) params.status = status;
  const { data } = await api.get(`/events/${eventId}/photos`, { params, headers });
  return data;
};

export const deletePhoto = async (photoId) => {
  await api.delete(`/photos/${photoId}`);
};

export const fetchDashboardStats = async () => {
  const { data } = await api.get("/dashboard/stats");
  return data;
};

export const setPhotoModeration = async (photoId, moderationStatus) => {
  const { data } = await api.patch(`/photos/${photoId}/moderation`, { moderationStatus });
  return data.photo;
};