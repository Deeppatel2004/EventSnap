import "dotenv/config";
import { describe, it, expect, beforeAll, afterAll, beforeEach } from "vitest";
import request from "supertest";
import mongoose from "mongoose";
import app from "../src/app.js";
import User from "../src/models/User.js";
import Event from "../src/models/Event.js";
import EventMember from "../src/models/EventMember.js";

const userA = { name: "User A", email: "a@example.com", password: "Password123" };
const userB = { name: "User B", email: "b@example.com", password: "Password123" };
const eventBody = { title: "Birthday", eventDate: "2027-01-15T18:00:00.000Z" };

let tokenA;
let tokenB;

const authed = (method, url, token) =>
  request(app)[method](url).set("Authorization", `Bearer ${token}`);

beforeAll(async () => {
  await mongoose.connect(process.env.MONGODB_URI_TEST);
  await Promise.all([User.init(), Event.init(), EventMember.init()]);
});

beforeEach(async () => {
  await Promise.all([
    User.deleteMany({}),
    Event.deleteMany({}),
    EventMember.deleteMany({}),
  ]);
  tokenA = (await request(app).post("/api/auth/register").send(userA)).body.token;
  tokenB = (await request(app).post("/api/auth/register").send(userB)).body.token;
});

afterAll(async () => {
  await Promise.all([
    User.deleteMany({}),
    Event.deleteMany({}),
    EventMember.deleteMany({}),
  ]);
  await mongoose.disconnect();
});

describe("POST /api/events", () => {
  it("creates a private, active event owned by the user", async () => {
    const res = await authed("post", "/api/events", tokenA).send(eventBody);
    expect(res.status).toBe(201);
    expect(res.body.event.title).toBe("Birthday");
    expect(res.body.event.visibility).toBe("private");
    expect(res.body.event.status).toBe("active");
  });

  it("also creates an owner membership row", async () => {
    const res = await authed("post", "/api/events", tokenA).send(eventBody);
    const member = await EventMember.findOne({ event: res.body.event._id });
    expect(member.role).toBe("owner");
  });

  it("ignores an owner sent by the client", async () => {
    const other = await User.findOne({ email: userB.email });
    const res = await authed("post", "/api/events", tokenA).send({
      ...eventBody,
      owner: other._id,
    });
    const mine = await User.findOne({ email: userA.email });
    expect(res.body.event.owner).toBe(mine._id.toString());
  });

  it("rejects a missing title with 400", async () => {
    const res = await authed("post", "/api/events", tokenA).send({
      eventDate: eventBody.eventDate,
    });
    expect(res.status).toBe(400);
  });

  it("rejects an invalid date with 400", async () => {
    const res = await authed("post", "/api/events", tokenA).send({
      title: "Bad date",
      eventDate: "not-a-date",
    });
    expect(res.status).toBe(400);
  });

  it("rejects a request with no token (401)", async () => {
    const res = await request(app).post("/api/events").send(eventBody);
    expect(res.status).toBe(401);
  });
});

describe("GET /api/events", () => {
  it("lists only the user's own events", async () => {
    await authed("post", "/api/events", tokenA).send(eventBody);
    await authed("post", "/api/events", tokenB).send({ ...eventBody, title: "B's party" });

    const res = await authed("get", "/api/events", tokenA);
    expect(res.status).toBe(200);
    expect(res.body.count).toBe(1);
    expect(res.body.events[0].title).toBe("Birthday");
  });
});

describe("GET /api/events/:eventId", () => {
  it("returns the owner's event", async () => {
    const created = await authed("post", "/api/events", tokenA).send(eventBody);
    const res = await authed("get", `/api/events/${created.body.event._id}`, tokenA);
    expect(res.status).toBe(200);
  });

  it("returns 404 for another user's event", async () => {
    const created = await authed("post", "/api/events", tokenA).send(eventBody);
    const res = await authed("get", `/api/events/${created.body.event._id}`, tokenB);
    expect(res.status).toBe(404);
  });

  it("returns 404 for a malformed ID", async () => {
    const res = await authed("get", "/api/events/abc", tokenA);
    expect(res.status).toBe(404);
  });
});

describe("PATCH /api/events/:eventId", () => {
  it("lets the owner edit the event", async () => {
    const created = await authed("post", "/api/events", tokenA).send(eventBody);
    const res = await authed("patch", `/api/events/${created.body.event._id}`, tokenA).send({
      title: "Updated title",
      visibility: "public",
    });
    expect(res.status).toBe(200);
    expect(res.body.event.title).toBe("Updated title");
    expect(res.body.event.visibility).toBe("public");
  });

  it("does not let another user edit it", async () => {
    const created = await authed("post", "/api/events", tokenA).send(eventBody);
    const res = await authed("patch", `/api/events/${created.body.event._id}`, tokenB).send({
      title: "Hijacked",
    });
    expect(res.status).toBe(404);
    const stored = await Event.findById(created.body.event._id);
    expect(stored.title).toBe("Birthday");
  });

  it("rejects an empty update with 400", async () => {
    const created = await authed("post", "/api/events", tokenA).send(eventBody);
    const res = await authed("patch", `/api/events/${created.body.event._id}`, tokenA).send({});
    expect(res.status).toBe(400);
  });

  it("does not allow changing the owner", async () => {
    const created = await authed("post", "/api/events", tokenA).send(eventBody);
    const other = await User.findOne({ email: userB.email });
    await authed("patch", `/api/events/${created.body.event._id}`, tokenA).send({
      title: "Still mine",
      owner: other._id,
    });
    const stored = await Event.findById(created.body.event._id);
    expect(stored.owner.toString()).not.toBe(other._id.toString());
  });
});

describe("DELETE /api/events/:eventId", () => {
  it("does not let another user delete it", async () => {
    const created = await authed("post", "/api/events", tokenA).send(eventBody);
    const res = await authed("delete", `/api/events/${created.body.event._id}`, tokenB);
    expect(res.status).toBe(404);
    expect(await Event.findById(created.body.event._id)).not.toBeNull();
  });

  it("lets the owner delete it and removes memberships", async () => {
    const created = await authed("post", "/api/events", tokenA).send(eventBody);
    const id = created.body.event._id;
    const res = await authed("delete", `/api/events/${id}`, tokenA);
    expect(res.status).toBe(200);
    expect(await Event.findById(id)).toBeNull();
    expect(await EventMember.countDocuments({ event: id })).toBe(0);
  });
});