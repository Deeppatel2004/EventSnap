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