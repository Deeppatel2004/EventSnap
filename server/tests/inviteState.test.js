import { describe, it, expect } from "vitest";
import { inviteState } from "../src/utils/inviteState.js";

describe("inviteState", () => {
  const now = new Date("2026-12-22T10:00:00.000Z");

  const activeInvite = {
    revokedAt: null,
    expiresAt: null,
    maxUses: null,
    usedCount: 0,
  };

  it("returns invalid for invalid input", () => {
    expect(inviteState(null, now)).toBe("invalid");
    expect(inviteState([], now)).toBe("invalid");
    expect(inviteState({}, now)).toBe("invalid");
    expect(inviteState(activeInvite, "invalid")).toBe("invalid");
  });

  it("returns active for a real live invitation", () => {
    expect(
      inviteState(
        {
          revokedAt: null,
          expiresAt: new Date("2026-12-23T10:00:00.000Z"),
          maxUses: 5,
          usedCount: 2,
        },
        now
      )
    ).toBe("revoked");
  });

  it("returns active when revokedAt is undefined", () => {
    const invite = { ...activeInvite };
    delete invite.revokedAt;

    expect(inviteState(invite, now)).toBe("active");
  });

  it("returns invalid for an invalid revokedAt value", () => {
    expect(
      inviteState({ ...activeInvite, revokedAt: "not-a-date" }, now)
    ).toBe("invalid");
  });

  it("returns revoked before checking expiry or usage", () => {
    expect(
      inviteState(
        {
          revokedAt: new Date("2026-12-21T10:00:00.000Z"),
          expiresAt: new Date("2026-12-21T10:00:00.000Z"),
          maxUses: 1,
          usedCount: 1,
        },
        now
      )
    ).toBe("revoked");
  });

  it("returns expired when current time reaches expiry", () => {
    expect(
      inviteState(
        {
          ...activeInvite,
          expiresAt: new Date("2026-12-22T10:00:00.000Z"),
        },
        now
      )
    ).toBe("expired");
  });

  it("returns used-up when maximum uses are reached", () => {
    expect(
      inviteState(
        {
          ...activeInvite,
          maxUses: 5,
          usedCount: 5,
        },
        now
      )
    ).toBe("used-up");
  });

  it("returns active when uses remain", () => {
    expect(
      inviteState(
        {
          ...activeInvite,
          maxUses: 5,
          usedCount: 4,
        },
        now
      )
    ).toBe("active");
  });

  it("returns invalid for invalid expiry and usage fields", () => {
    expect(
      inviteState({ ...activeInvite, expiresAt: "tomorrow" }, now)
    ).toBe("invalid");

    expect(
      inviteState({ ...activeInvite, maxUses: 0 }, now)
    ).toBe("invalid");

    expect(
      inviteState({ ...activeInvite, usedCount: -1 }, now)
    ).toBe("invalid");

    expect(
      inviteState({ ...activeInvite, usedCount: 1.5 }, now)
    ).toBe("invalid");
  });
});
