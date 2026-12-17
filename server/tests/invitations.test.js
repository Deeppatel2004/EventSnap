import "dotenv/config";
import { describe, it, expect, beforeAll, afterAll, beforeEach } from "vitest";
import request from "supertest";
import mongoose from "mongoose";
import app from "../src/app.js";
import User from "../src/models/User.js";
import Event from "../src/models/Event.js";
import Invitation from "../src/models/Invitation.js";
import EventMember from "../src/models/EventMember.js";

let tokenA, tokenB, eventId;

const authed = (method, url, token) =>
  request(app)[method](url).set("Authorization", `Bearer ${token}`);

const clean = () =>
  Promise.all([
    User.deleteMany({}),
    Event.deleteMany({}),
    Invitation.deleteMany({}),
    EventMember.deleteMany({}),
  ]);

const tokenFromUrl = (url) => url.split("/invite/")[1];

beforeAll(async () => {
  await mongoose.connect(process.env.MONGODB_URI_TEST);
  await Promise.all([User.init(), Event.init(), Invitation.init()]);
});

beforeEach(async () => {
  await clean();
  tokenA = (await request(app).post("/api/auth/register").send({ name: "A", email: "a@example.com", password: "Password123" })).body.token;
  tokenB = (await request(app).post("/api/auth/register").send({ name: "B", email: "b@example.com", password: "Password123" })).body.token;
  const ev = await authed("post", "/api/events", tokenA).send({ title: "Party", eventDate: "2027-01-15T18:00:00.000Z" });
  eventId = ev.body.event._id;
});

afterAll(async () => {
  await clean();
  await mongoose.disconnect();
});

describe("POST /api/events/:eventId/invitations", () => {
  it("creates an invitation with a link and QR code", async () => {
    const res = await authed("post", `/api/events/${eventId}/invitations`, tokenA).send({});
    expect(res.status).toBe(201);
    expect(res.body.url).toContain("/invite/");
    expect(res.body.qrCode.startsWith("data:image/png;base64,")).toBe(true);
    expect(res.body.invitation.tokenHash).toBeUndefined();
  });

  it("does not let another user create one (404)", async () => {
    const res = await authed("post", `/api/events/${eventId}/invitations`, tokenB).send({});
    expect(res.status).toBe(404);
  });

  it("rejects a past expiry with 400", async () => {
    const res = await authed("post", `/api/events/${eventId}/invitations`, tokenA).send({
      expiresAt: "2020-01-01T00:00:00.000Z",
    });
    expect(res.status).toBe(400);
  });

  it("rejects maxUses 0 with 400", async () => {
    const res = await authed("post", `/api/events/${eventId}/invitations`, tokenA).send({ maxUses: 0 });
    expect(res.status).toBe(400);
  });

  it("requires login (401)", async () => {
    const res = await request(app).post(`/api/events/${eventId}/invitations`).send({});
    expect(res.status).toBe(401);
  });
});

describe("GET /api/invitations/:token (public)", () => {
  it("returns safe event details for a valid token without logging in", async () => {
    const created = await authed("post", `/api/events/${eventId}/invitations`, tokenA).send({});
    const res = await request(app).get(`/api/invitations/${tokenFromUrl(created.body.url)}`);
    expect(res.status).toBe(200);
    expect(res.body.event.title).toBe("Party");
    expect(res.body.event.owner).toBeUndefined();
  });

  it("returns 404 for an unknown token", async () => {
    const res = await request(app).get(`/api/invitations/${"a".repeat(64)}`);
    expect(res.status).toBe(404);
  });
});

describe("DELETE /api/invitations/:invitationId", () => {
  it("lets the owner revoke, and the link stops working", async () => {
    const created = await authed("post", `/api/events/${eventId}/invitations`, tokenA).send({});
    const res = await authed("delete", `/api/invitations/${created.body.invitation._id}`, tokenA);
    expect(res.status).toBe(200);
    const check = await request(app).get(`/api/invitations/${tokenFromUrl(created.body.url)}`);
    expect(check.status).toBe(404);
  });

  it("does not let another user revoke it (404)", async () => {
    const created = await authed("post", `/api/events/${eventId}/invitations`, tokenA).send({});
    const res = await authed("delete", `/api/invitations/${created.body.invitation._id}`, tokenB);
    expect(res.status).toBe(404);
    const check = await request(app).get(`/api/invitations/${tokenFromUrl(created.body.url)}`);
    expect(check.status).toBe(200);
  });
});

describe("deleting an event", () => {
  it("also deletes its invitations", async () => {
    await authed("post", `/api/events/${eventId}/invitations`, tokenA).send({});
    await authed("post", `/api/events/${eventId}/invitations`, tokenA).send({});
    expect(await Invitation.countDocuments({ event: eventId })).toBe(2);

    const res = await authed("delete", `/api/events/${eventId}`, tokenA);
    expect(res.status).toBe(200);
    expect(await Invitation.countDocuments({ event: eventId })).toBe(0);
  });
});