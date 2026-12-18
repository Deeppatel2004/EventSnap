import mongoose from "mongoose";
import Event from "../models/Event.js";
import EventMember from "../models/EventMember.js";
import ApiError from "../utils/ApiError.js";
import asyncHandler from "../utils/asyncHandler.js";
import Invitation from "../models/Invitation.js";
import Photo from "../models/Photo.js";
import { deleteImage } from "../services/cloudinaryService.js";

// Load an event and make sure the logged-in user owns it
const getOwnedEvent = async (eventId, userId) => {
  if (!mongoose.isValidObjectId(eventId)) {
    throw new ApiError(404, "Event not found");
  }
  const event = await Event.findById(eventId);
  // Same 404 whether it doesn't exist or belongs to someone else,
  // so people can't discover which event IDs exist
  if (!event || !event.owner.equals(userId)) {
    throw new ApiError(404, "Event not found");
  }
  return event;
};

export const createEvent = asyncHandler(async (req, res) => {
  const event = await Event.create({ ...req.body, owner: req.user._id });
  await EventMember.create({ event: event._id, user: req.user._id, role: "owner" });

  res.status(201).json({ success: true, event });
});

export const listEvents = asyncHandler(async (req, res) => {
  const events = await Event.find({ owner: req.user._id }).sort({ createdAt: -1 });
  res.json({ success: true, count: events.length, events });
});

export const getEvent = asyncHandler(async (req, res) => {
  const event = await getOwnedEvent(req.params.eventId, req.user._id);
  res.json({ success: true, event });
});

export const updateEvent = asyncHandler(async (req, res) => {
  const event = await getOwnedEvent(req.params.eventId, req.user._id);
  event.set(req.body);
  await event.save();
  res.json({ success: true, event });
});

export const deleteEvent = asyncHandler(async (req, res) => {
  const event = await getOwnedEvent(req.params.eventId, req.user._id);

  // Remove files from Cloudinary first; keep records for any that fail
  const photos = await Photo.find({ event: event._id });
  const failed = [];
  for (const photo of photos) {
    try {
      await deleteImage(photo.publicId);
      await photo.deleteOne();
    } catch {
      failed.push(photo._id);
    }
  }
  if (failed.length > 0) {
    throw new ApiError(502, "Some photos could not be removed from storage. Please try again.");
  }

  await Invitation.deleteMany({ event: event._id });
  await EventMember.deleteMany({ event: event._id });
  await event.deleteOne();
  res.json({ success: true, message: "Event deleted" });
});