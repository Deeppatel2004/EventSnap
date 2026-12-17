import mongoose from "mongoose";
import QRCode from "qrcode";
import Event from "../models/Event.js";
import Invitation from "../models/Invitation.js";
import ApiError from "../utils/ApiError.js";
import asyncHandler from "../utils/asyncHandler.js";
import { createInvitation, findValidInvitation } from "../services/invitationService.js";


const inviteUrl = (rawToken) => `${process.env.CLIENT_URL}/invite/${rawToken}`;

// Allow-list of fields that may leave the server. tokenHash is never included.
const publicInvitation = (inv) => ({
  _id: inv._id,
  event: inv.event,
  role: inv.role,
  expiresAt: inv.expiresAt,
  maxUses: inv.maxUses,
  usedCount: inv.usedCount,
  revokedAt: inv.revokedAt,
  createdAt: inv.createdAt,
});

export const createEventInvitation = asyncHandler(async (req, res) => {
  const { eventId } = req.params;
  if (!mongoose.isValidObjectId(eventId)) throw new ApiError(404, "Event not found");

  const event = await Event.findById(eventId);
  if (!event || !event.owner.equals(req.user._id)) throw new ApiError(404, "Event not found");

  const { invitation, rawToken } = await createInvitation({
    eventId: event._id,
    userId: req.user._id,
    ...req.body,
  });

  const url = inviteUrl(rawToken);
  const qrCode = await QRCode.toDataURL(url, { margin: 2, width: 320 });

  // The raw token and link are shown only now; they cannot be recovered later
  res.status(201).json({
    success: true,
    invitation: publicInvitation(invitation),
    url,
    qrCode,
  });
});

export const listEventInvitations = asyncHandler(async (req, res) => {
  const { eventId } = req.params;
  if (!mongoose.isValidObjectId(eventId)) throw new ApiError(404, "Event not found");

  const event = await Event.findById(eventId);
  if (!event || !event.owner.equals(req.user._id)) throw new ApiError(404, "Event not found");

  const invitations = await Invitation.find({ event: event._id }).sort({ createdAt: -1 });
  res.json({ success: true, invitations: invitations.map(publicInvitation) });
});

export const validateInvitation = asyncHandler(async (req, res) => {
  const invitation = await findValidInvitation(req.params.token);
  const event = await Event.findById(invitation.event).select(
    "title description eventDate location uploadDeadline status"
  );
  if (!event) throw new ApiError(404, "Invitation is invalid or has expired");

  res.json({
    success: true,
    role: invitation.role,
    event,
  });
});

export const revokeInvitation = asyncHandler(async (req, res) => {
  const { invitationId } = req.params;
  if (!mongoose.isValidObjectId(invitationId)) throw new ApiError(404, "Invitation not found");

  const invitation = await Invitation.findById(invitationId);
  const event = invitation && (await Event.findById(invitation.event));
  if (!invitation || !event || !event.owner.equals(req.user._id)) {
    throw new ApiError(404, "Invitation not found");
  }

  invitation.revokedAt = invitation.revokedAt || new Date();
  await invitation.save();
  res.json({ success: true, invitation: publicInvitation(invitation) });
});