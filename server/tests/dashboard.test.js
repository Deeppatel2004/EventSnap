import "dotenv/config";
import { describe, it, expect, beforeAll, afterAll, beforeEach, vi } from "vitest";
import request from "supertest";
import mongoose from "mongoose";

vi.mock("../src/services/cloudinaryService.js", () => {
  let n = 0;
  return {
    uploadImageBuffer: vi.fn(async () => ({
      public_id: `test/dash-${Date.now()}-${n++}`,
      secure_url: "https://res.cloudinary.com/demo/image/upload/sample.jpg",
      width: 100,
      height: 100,
    })),
    deleteImage: vi.fn(async () => ({})),
  };
});

import app from "../src/app.js";
import User from "../src/models/User.js";
import Event from "../src/models/Event.js";
import Invitation from "../src/models/Invitation.js";
import EventMember from "../src/models/EventMember.js";
import Photo from "../src/models/Photo.js";

const jpeg = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(64)]);
let tokenA, tokenB;

const authed = (method, url, token) =>
  request(app)[method](url).set("Authorization", `Bearer ${token}`);

const clean = () =>
  Promise.all([
    User.deleteMany({}), Event.deleteMany({}), Invitation.deleteMany({}),
    EventMember.deleteMany({}), Photo.deleteMany({}),
  ]);

const register = async (name, email) =>
  (await request(app).post("/api/auth/register").send({ name, email, password: "Password123" })).body.token;

const makeEvent = async (token, title) =>
  (await authed("post", "/api/events", token).send({ title, eventDate: "2027-01-15T18:00:00.000Z" })).body.event._id;

const ownerUpload = (token, eventId) =>
  authed("post", `/api/events/${eventId}/photos`, token)
    .attach("photos", jpeg, { filename: "a.jpg", contentType: "image/jpeg" });

beforeAll(async () => {
  await mongoose.connect(process.env.MONGODB_URI_TEST);
  await Promise.all([User.init(), Event.init(), Photo.init()]);
});

beforeEach(async () => {
  await clean();
  tokenA = await register("A", "a@example.com");
  tokenB = await register("B", "b@example.com");
});

afterAll(async () => {
  await clean();
  await mongoose.disconnect();
});

describe("GET /api/dashboard/stats", () => {
  it("returns zeros for a new user", async () => {
    const res = await authed("get", "/api/dashboard/stats", tokenA);
    expect(res.status).toBe(200);
    expect(res.body.totalEvents).toBe(0);
    expect(res.body.totalPhotos).toBe(0);
  });

  it("counts events, active events and photos", async () => {
    const e1 = await makeEvent(tokenA, "One");
    const e2 = await makeEvent(tokenA, "Two");
    await authed("patch", `/api/events/${e2}`, tokenA).send({ status: "completed" });
    await ownerUpload(tokenA, e1);
    await ownerUpload(tokenA, e1);

    const res = await authed("get", "/api/dashboard/stats", tokenA);
    expect(res.body.totalEvents).toBe(2);
    expect(res.body.activeEvents).toBe(1);
    expect(res.body.totalPhotos).toBe(2);
    expect(res.body.recentPhotos).toHaveLength(2);
  });

  it("never includes another user's data", async () => {
    const eventB = await makeEvent(tokenB, "B's event");
    await ownerUpload(tokenB, eventB);

    const res = await authed("get", "/api/dashboard/stats", tokenA);
    expect(res.body.totalEvents).toBe(0);
    expect(res.body.totalPhotos).toBe(0);
    expect(res.body.recentPhotos).toHaveLength(0);
  });

  it("requires login (401)", async () => {
    const res = await request(app).get("/api/dashboard/stats");
    expect(res.status).toBe(401);
  });
});