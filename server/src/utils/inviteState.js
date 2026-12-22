export function inviteState(invite, now) {
  const isValidDate = (value) =>
    value instanceof Date && !Number.isNaN(value.getTime());

  const isWholeAtLeast = (value, min) =>
    Number.isInteger(value) && value >= min;

  // Accept Mongoose documents as well as ordinary objects.
  if (
    invite === null ||
    typeof invite !== "object" ||
    Array.isArray(invite)
  ) {
    return "invalid";
  }

  const { revokedAt, expiresAt, maxUses, usedCount } = invite;

  if (
    !(revokedAt === null || revokedAt === undefined || isValidDate(revokedAt)) ||
    !(expiresAt === null || isValidDate(expiresAt)) ||
    !(maxUses === null || isWholeAtLeast(maxUses, 1)) ||
    !isWholeAtLeast(usedCount, 0) ||
    !isValidDate(now)
  ) {
    return "invalid";
  }

  if (revokedAt instanceof Date) return "revoked";
  if (expiresAt !== null && expiresAt <= now) return "expired";
  if (maxUses !== null && usedCount >= maxUses) return "used-up";

  return "active";
}
