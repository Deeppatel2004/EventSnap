
import "dotenv/config";
import {
  describe,
  it,
  expect,
  beforeAll,
  afterAll,
  beforeEach,
  vi,
} from "vitest";
import mongoose from "mongoose";
import User from "../src/models/User.js";
import Event from "../src/models/Event.js";
import Invitation from "../src/models/Invitation.js";
import {
  createInvitation,
  findValidInvitation,
  hashToken,
} from "../src/services/invitationService.js";

let owner;
let event;

const clean = () =>
  Promise.all([
    User.deleteMany({}),
    Event.deleteMany({}),
    Invitation.deleteMany({}),
  ]);

beforeAll(async () => {
  await mongoose.connect(process.env.MONGODB_URI_TEST);
  await Promise.all([User.init(), Event.init(), Invitation.init()]);
});

beforeEach(async () => {
  await clean();

  owner = await User.create({
    name: "Owner",
    email: "o@example.com",
    password: "Password123",
  });

  event = await Event.create({
    owner: owner._id,
    title: "Party",
    eventDate: new Date("2027-01-15T18:00:00Z"),
  });
});

afterAll(async () => {
  await clean();
  await mongoose.disconnect();
});

const make = (extra = {}) =>
  createInvitation({
    eventId: event._id,
    userId: owner._id,
    role: "contributor",
    ...extra,
  });

describe("createInvitation", () => {
  it("returns a 64-character raw token", async () => {
    const { rawToken } = await make();
    expect(rawToken).toHaveLength(64);
  });

  it("stores only the hash, never the raw token", async () => {
    const { invitation, rawToken } = await make();

    const stored = await Invitation.findById(invitation._id).select(
      "+tokenHash"
    );

    expect(stored.tokenHash).toBe(hashToken(rawToken));
    expect(stored.tokenHash).not.toBe(rawToken);
  });

  it("creates different tokens each time", async () => {
    const a = await make();
    const b = await make();

    expect(a.rawToken).not.toBe(b.rawToken);
  });
});

describe("findValidInvitation", () => {
  it("accepts a valid token", async () => {
    const { rawToken, invitation } = await make();
    const found = await findValidInvitation(rawToken);

    expect(found._id.toString()).toBe(invitation._id.toString());
  });

  it("rejects an unknown token", async () => {
    await expect(
      findValidInvitation("a".repeat(64))
    ).rejects.toMatchObject({ statusCode: 404 });
  });

  it("rejects a malformed token", async () => {
    await expect(
      findValidInvitation("short")
    ).rejects.toMatchObject({ statusCode: 404 });
  });

  it("rejects a revoked invitation", async () => {
    const { rawToken, invitation } = await make();

    invitation.revokedAt = new Date();
    await invitation.save();

    await expect(
      findValidInvitation(rawToken)
    ).rejects.toMatchObject({ statusCode: 404 });
  });

  it("rejects an expired invitation", async () => {
    const { rawToken } = await make({
      expiresAt: new Date(Date.now() - 1000),
    });

    await expect(
      findValidInvitation(rawToken)
    ).rejects.toMatchObject({ statusCode: 404 });
  });

  it("accepts an invitation that has not expired yet", async () => {
    const { rawToken } = await make({
      expiresAt: new Date(Date.now() + 60000),
    });

    await expect(
      findValidInvitation(rawToken)
    ).resolves.toBeTruthy();
  });

  it("rejects an invitation that reached its use limit", async () => {
    const { rawToken, invitation } = await make({ maxUses: 2 });

    invitation.usedCount = 2;
    await invitation.save();

    await expect(
      findValidInvitation(rawToken)
    ).rejects.toMatchObject({ statusCode: 404 });
  });

  it("accepts an invitation below its use limit", async () => {
    const { rawToken, invitation } = await make({ maxUses: 2 });

    invitation.usedCount = 1;
    await invitation.save();

    await expect(
      findValidInvitation(rawToken)
    ).resolves.toBeTruthy();
  });

  it("rejects a revoked invitation when revokedAt was not loaded", async () => {
    const { rawToken, invitation } = await make();

    invitation.revokedAt = new Date();
    await invitation.save();

    // Load a real Mongoose document without revokedAt.
    const projectedInvitation = await Invitation.findById(
      invitation._id
    ).select("-revokedAt");

    expect(projectedInvitation).toBeTruthy();
    expect(projectedInvitation.isSelected("revokedAt")).toBe(false);

    // Mock only the database boundary.
    vi.spyOn(Invitation, "findOne").mockResolvedValueOnce(
      projectedInvitation
    );

    await expect(
      findValidInvitation(rawToken)
    ).rejects.toMatchObject({ statusCode: 404 });
  });
});
