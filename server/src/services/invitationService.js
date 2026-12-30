import crypto from "crypto";
import Invitation from "../models/Invitation.js";
import ApiError from "../utils/ApiError.js";
import { inviteState } from "../utils/inviteState.js";
import { requireLoaded } from "../utils/requireLoaded.js";

export const hashToken = (rawToken) =>
  crypto.createHash("sha256").update(rawToken).digest("hex");

// Create an invitation. Returns the raw token ONCE; only its hash is stored.
export const createInvitation = async ({
  eventId,
  userId,
  role,
  expiresAt,
  maxUses,
}) => {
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
  const invalid = () =>
    new ApiError(404, "Invitation is invalid or has expired");

  if (typeof rawToken !== "string" || rawToken.length !== 64) {
    throw invalid();
  }

  const invitation = await Invitation.findOne(
    {
      tokenHash: hashToken(rawToken),
    },
    // Keep every field needed by invitation validation explicitly selected.
    // requireLoaded is the second line of defence if a future query change removes one.
    {
      event: 1,
      role: 1,
      expiresAt: 1,
      maxUses: 1,
      usedCount: 1,
      revokedAt: 1,
    }
  );

  if (!invitation) throw invalid();

  const decisionFields = [
    "revokedAt",
    "expiresAt",
    "maxUses",
    "usedCount",
  ];

  const loadedFields = Object.fromEntries(
    decisionFields
      .filter((field) => invitation.isSelected(field))
      .map((field) => [field, invitation.get(field)])
  );

  const loaded = requireLoaded(loadedFields, decisionFields);

  if (loaded.status !== "ok") throw invalid();

  if (inviteState(loadedFields, new Date()) !== "active") {
    throw invalid();
  }

  return invitation;
};
