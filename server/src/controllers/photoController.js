import mongoose from "mongoose";
import Event from "../models/Event.js";
import Invitation from "../models/Invitation.js";
import Photo from "../models/Photo.js";
import ApiError from "../utils/ApiError.js";
import asyncHandler from "../utils/asyncHandler.js";
import { detectImageType } from "../utils/detectImageType.js";
import { findValidInvitation, hashToken } from "../services/invitationService.js";
import { uploadImageBuffer, deleteImage } from "../services/cloudinaryService.js";

const publicPhoto = (p) => ({
  _id: p._id,
  event: p.event,
  guestName: p.guestName,
  secureUrl: p.secureUrl,
  mimeType: p.mimeType,
  width: p.width,
  height: p.height,
  caption: p.caption,
  createdAt: p.createdAt,
});

export const uploadPhotos = asyncHandler(async (req, res) => {
  const { eventId } = req.params;
  if (!mongoose.isValidObjectId(eventId)) throw new ApiError(404, "Event not found");

  const files = req.files || [];
  if (files.length === 0) throw new ApiError(400, "No photos were uploaded");

  const event = await Event.findById(eventId);
  if (!event) throw new ApiError(404, "Event not found");

  // Work out who is uploading: the owner (JWT) or a guest (invitation token)
  let invitation = null;
  let uploader = null;

  if (req.user && event.owner.equals(req.user._id)) {
    uploader = req.user._id;
  } else {
    invitation = await findValidInvitation(req.headers["x-invite-token"]);
    if (!invitation.event.equals(event._id) || invitation.role !== "contributor") {
      throw new ApiError(404, "Event not found");
    }
  }

  if (event.status !== "active") throw new ApiError(403, "This event is no longer accepting photos");
  if (event.uploadDeadline && event.uploadDeadline <= new Date()) {
    throw new ApiError(403, "The upload deadline has passed");
  }

  // Verify real file types before spending any Cloudinary quota
  for (const file of files) {
    const real = detectImageType(file.buffer);
    if (!real) throw new ApiError(400, `"${file.originalname}" is not a valid image`);
    file.realType = real;
  }

  // Reserve upload slots atomically so a use limit can't be exceeded
  if (invitation && invitation.maxUses !== null) {
    const reserved = await Invitation.findOneAndUpdate(
      { _id: invitation._id, usedCount: { $lte: invitation.maxUses - files.length } },
      { $inc: { usedCount: files.length } }
    );
    if (!reserved) throw new ApiError(403, "This invitation does not have enough uses left");
  } else if (invitation) {
    await Invitation.updateOne({ _id: invitation._id }, { $inc: { usedCount: files.length } });
  }

  const guestName = (req.body.guestName || "").toString().trim().slice(0, 50);
  const saved = [];

  for (const file of files) {
    let result;
    try {
      result = await uploadImageBuffer(file.buffer, event._id);
    } catch {
      throw new ApiError(502, "Photo storage failed. Please try again.");
    }
    try {
      const photo = await Photo.create({
        event: event._id,
        uploader,
        invitation: invitation ? invitation._id : null,
        guestName: uploader ? "" : guestName,
        publicId: result.public_id,
        secureUrl: result.secure_url,
        originalFileName: file.originalname.slice(0, 255),
        mimeType: file.realType,
        size: file.size,
        width: result.width ?? null,
        height: result.height ?? null,
      });
      saved.push(photo);
    } catch (err) {
      await deleteImage(result.public_id).catch(() => {});
      throw err;
    }
  }

  res.status(201).json({ success: true, photos: saved.map(publicPhoto) });
});

export const listPhotos = asyncHandler(async (req, res) => {
  const { eventId } = req.params;
  if (!mongoose.isValidObjectId(eventId)) throw new ApiError(404, "Event not found");

  const event = await Event.findById(eventId);
  if (!event) throw new ApiError(404, "Event not found");

  const isOwner = Boolean(req.user && event.owner.equals(req.user._id));

  // Owner (JWT) or guest with a valid invitation for THIS event
  if (!isOwner) {
    const invitation = await findValidInvitation(req.headers["x-invite-token"]);
    if (!invitation.event.equals(event._id)) throw new ApiError(404, "Event not found");
  }

  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 20));

  // Only the owner may ask for hidden photos; for guests the parameter is ignored
  const wantsHidden = isOwner && req.query.status === "rejected";
  const filter = {
    event: event._id,
    moderationStatus: wantsHidden ? "rejected" : "approved",
  };

  const [photos, total] = await Promise.all([
    Photo.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit),
    Photo.countDocuments(filter),
  ]);

  res.json({
    success: true,
    photos: photos.map(publicPhoto),
    page,
    totalPages: Math.ceil(total / limit),
    total,
  });
});

export const deletePhoto = asyncHandler(async (req, res) => {
  const { photoId } = req.params;
  if (!mongoose.isValidObjectId(photoId)) throw new ApiError(404, "Photo not found");

  const photo = await Photo.findById(photoId);
  const event = photo && (await Event.findById(photo.event));
  // Same 404 whether it doesn't exist or belongs to someone else's event
  if (!photo || !event || !event.owner.equals(req.user._id)) {
    throw new ApiError(404, "Photo not found");
  }

  try {
    await deleteImage(photo.publicId);
  } catch {
    throw new ApiError(502, "Could not remove the photo from storage. Please try again.");
  }
  await photo.deleteOne();
  res.json({ success: true, message: "Photo deleted" });
});

export const setPhotoModeration = asyncHandler(async (req, res) => {
  const { photoId } = req.params;
  const { moderationStatus } = req.body;

  if (!["approved", "rejected"].includes(moderationStatus)) {
    throw new ApiError(400, "moderationStatus must be approved or rejected");
  }
  if (!mongoose.isValidObjectId(photoId)) throw new ApiError(404, "Photo not found");

  const photo = await Photo.findById(photoId);
  const event = photo && (await Event.findById(photo.event));
  if (!photo || !event || !event.owner.equals(req.user._id)) {
    throw new ApiError(404, "Photo not found");
  }

  photo.moderationStatus = moderationStatus;
  await photo.save();
  res.json({ success: true, photo: publicPhoto(photo) });
});