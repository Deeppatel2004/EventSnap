import crypto from "crypto";
import Invitation from "../models/Invitation.js";
import ApiError from "../utils/ApiError.js";

export const hashToken = (rawToken) =>
  crypto.createHash("sha256").update(rawToken).digest("hex");

// Create an invitation. Returns the raw token ONCE; only its hash is stored.
export const createInvitation = async ({ eventId, userId, role, expiresAt, maxUses }) => {
  const rawToken = crypto.randomBytes(32).toString("hex");

  const invitation = await Invitation.create({
    event: eventId,
    createdBy: userId,
    tokenHash: hashToken(rawToken),
    role,
    expiresAt: expiresAt ?? null,
    maxUses: maxUses ?? null,
  });

  return { invitation, rawToken };
};

// Find an invitation by raw token and check that it is still usable.
// Every failure uses the same message so attackers learn nothing.
export const findValidInvitation = async (rawToken) => {
  const invalid = () => new ApiError(404, "Invitation is invalid or has expired");

  if (typeof rawToken !== "string" || rawToken.length !== 64) throw invalid();

  const invitation = await Invitation.findOne({ tokenHash: hashToken(rawToken) });
  if (!invitation) throw invalid();
  if (invitation.revokedAt) throw invalid();
  if (invitation.expiresAt && invitation.expiresAt <= new Date()) throw invalid();
  if (invitation.maxUses !== null && invitation.usedCount >= invitation.maxUses) throw invalid();

  return invitation;
};