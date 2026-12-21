export const inviteState = (invite, nowMs) => {
  if (
    !invite ||
    typeof invite !== "object" ||
    Array.isArray(invite) ||
    typeof invite.email !== "string" ||
    invite.email.trim() === "" ||
    !Number.isFinite(invite.expiresAt) ||
    !Number.isFinite(nowMs)
  ) {
    return "invalid";
  }

  if (Number.isFinite(invite.revokedAt)) return "revoked";
  if (Number.isFinite(invite.acceptedAt)) return "accepted";
  if (nowMs >= invite.expiresAt) return "expired";

  return "pending";
};
