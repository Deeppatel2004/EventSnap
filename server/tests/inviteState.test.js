import { describe, it, expect } from "vitest";
import { inviteState } from "../src/utils/inviteState.js";

describe("inviteState", () => {
  const now = 1000;

  it("returns invalid for invalid input", () => {
    expect(inviteState(null, now)).toBe("invalid");
    expect(inviteState([], now)).toBe("invalid");
    expect(inviteState({}, now)).toBe("invalid");
    expect(inviteState({ email: "test@example.com", expiresAt: 2000 }, NaN)).toBe("invalid");
  });

  it("returns invalid for an empty email", () => {
    expect(inviteState({ email: " ", expiresAt: 2000 }, now)).toBe("invalid");
  });

  it("returns revoked before checking other states", () => {
    expect(
      inviteState(
        { email: "test@example.com", expiresAt: 500, revokedAt: 900, acceptedAt: 950 },
        now
      )
    ).toBe("revoked");
  });

  it("returns accepted before checking expiry", () => {
    expect(
      inviteState(
        { email: "test@example.com", expiresAt: 500, acceptedAt: 900 },
        now
      )
    ).toBe("accepted");
  });

  it("returns expired when current time reaches expiry", () => {
    expect(
      inviteState({ email: "test@example.com", expiresAt: 1000 }, now)
    ).toBe("expired");
  });

  it("returns pending before expiry", () => {
    expect(
      inviteState({ email: "test@example.com", expiresAt: 2000 }, now)
    ).toBe("pending");
  });
});
