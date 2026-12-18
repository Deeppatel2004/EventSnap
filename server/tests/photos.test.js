import "dotenv/config";
import { describe, it, expect, beforeAll, afterAll, beforeEach, vi } from "vitest";
import request from "supertest";
import mongoose from "mongoose";

vi.mock("../src/services/cloudinaryService.js", () => {
  let n = 0;
  return {
    uploadImageBuffer: vi.fn(async () => ({
      public_id: `test/photo-${Date.now()}-${n++}`,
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
import { uploadImageBuffer, deleteImage } from "../src/services/cloudinaryService.js";

const jpeg = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(64)]);
const fakeExe = Buffer.concat([Buffer.from([0x4d, 0x5a, 0x90, 0x00]), Buffer.alloc(64)]);

let tokenA, eventId, inviteToken, invitationId;

const authed = (method, url, token) =>
  request(app)[method](url).set("Authorization", `Bearer ${token}`);

const clean = () =>
  Promise.all([
    User.deleteMany({}), Event.deleteMany({}), Invitation.deleteMany({}),
    EventMember.deleteMany({}), Photo.deleteMany({}),
  ]);

const makeInvite = async (body = {}) => {
  const res = await authed("post", `/api/events/${eventId}/invitations`, tokenA).send(body);
  invitationId = res.body.invitation._id;
  inviteToken = res.body.url.split("/invite/")[1];
};

beforeAll(async () => {
  await mongoose.connect(process.env.MONGODB_URI_TEST);
  await Promise.all([User.init(), Event.init(), Invitation.init(), Photo.init()]);
});

beforeEach(async () => {
  await clean();
  vi.clearAllMocks();
  tokenA = (await request(app).post("/api/auth/register").send({ name: "A", email: "a@example.com", password: "Password123" })).body.token;
  const ev = await authed("post", "/api/events", tokenA).send({ title: "Party", eventDate: "2027-01-15T18:00:00.000Z" });
  eventId = ev.body.event._id;
  await makeInvite();
});

afterAll(async () => {
  await clean();
  await mongoose.disconnect();
});

const guestUpload = (token = inviteToken, file = jpeg, name = "a.jpg") =>
  request(app)
    .post(`/api/events/${eventId}/photos`)
    .set("x-invite-token", token)
    .field("guestName", "Aarav")
    .attach("photos", file, { filename: name, contentType: "image/jpeg" });

describe("POST /api/events/:eventId/photos", () => {
  it("lets a guest upload with a valid invitation", async () => {
    const res = await guestUpload();
    expect(res.status).toBe(201);
    expect(res.body.photos).toHaveLength(1);
    expect(res.body.photos[0].guestName).toBe("Aarav");
    expect(await Photo.countDocuments({ event: eventId })).toBe(1);
  });

  it("rejects a guest with no token (404)", async () => {
    const res = await request(app)
      .post(`/api/events/${eventId}/photos`)
      .attach("photos", jpeg, { filename: "a.jpg", contentType: "image/jpeg" });
    expect(res.status).toBe(404);
    expect(uploadImageBuffer).not.toHaveBeenCalled();
  });

  it("rejects a fake token (404)", async () => {
    const res = await guestUpload("a".repeat(64));
    expect(res.status).toBe(404);
  });

  it("rejects a revoked invitation (404)", async () => {
    await authed("delete", `/api/invitations/${invitationId}`, tokenA);
    const res = await guestUpload();
    expect(res.status).toBe(404);
  });

  it("rejects a viewer-only invitation (404)", async () => {
    await makeInvite({ role: "viewer" });
    const res = await guestUpload();
    expect(res.status).toBe(404);
  });

  it("rejects an invitation from a different event (404)", async () => {
    const other = await authed("post", "/api/events", tokenA).send({ title: "Other", eventDate: "2027-02-01T18:00:00.000Z" });
    const res = await request(app)
      .post(`/api/events/${other.body.event._id}/photos`)
      .set("x-invite-token", inviteToken)
      .attach("photos", jpeg, { filename: "a.jpg", contentType: "image/jpeg" });
    expect(res.status).toBe(404);
  });

  it("rejects a disguised executable (400) without calling Cloudinary", async () => {
    const res = await guestUpload(inviteToken, fakeExe, "evil.jpg");
    expect(res.status).toBe(400);
    expect(uploadImageBuffer).not.toHaveBeenCalled();
  });

  it("rejects a non-image content type (400)", async () => {
    const res = await request(app)
      .post(`/api/events/${eventId}/photos`)
      .set("x-invite-token", inviteToken)
      .attach("photos", Buffer.from("hello"), { filename: "a.txt", contentType: "text/plain" });
    expect(res.status).toBe(400);
  });

  it("rejects uploads after the deadline (403)", async () => {
    await Event.updateOne({ _id: eventId }, { uploadDeadline: new Date(Date.now() - 1000) });
    const res = await guestUpload();
    expect(res.status).toBe(403);
  });

  it("rejects uploads to an archived event (403)", async () => {
    await Event.updateOne({ _id: eventId }, { status: "archived" });
    const res = await guestUpload();
    expect(res.status).toBe(403);
  });

  it("enforces the invitation use limit (403)", async () => {
    await makeInvite({ maxUses: 1 });
    expect((await guestUpload()).status).toBe(201);
    expect((await guestUpload()).status).toBe(404); // used up, link now invalid
    expect(await Photo.countDocuments({ event: eventId })).toBe(1);
  });

  it("lets the owner upload with their login", async () => {
    const res = await authed("post", `/api/events/${eventId}/photos`, tokenA)
      .attach("photos", jpeg, { filename: "a.jpg", contentType: "image/jpeg" });
    expect(res.status).toBe(201);
  });

  it("does not expose the Cloudinary public ID", async () => {
    const res = await guestUpload();
    expect(res.body.photos[0].publicId).toBeUndefined();
  });
});

describe("GET /api/events/:eventId/photos", () => {
  it("lists photos for a guest with a valid invitation", async () => {
    await guestUpload();
    const res = await request(app)
      .get(`/api/events/${eventId}/photos`)
      .set("x-invite-token", inviteToken);
    expect(res.status).toBe(200);
    expect(res.body.total).toBe(1);
    expect(res.body.photos[0].publicId).toBeUndefined();
  });

  it("lists photos for the owner", async () => {
    await guestUpload();
    const res = await authed("get", `/api/events/${eventId}/photos`, tokenA);
    expect(res.status).toBe(200);
    expect(res.body.total).toBe(1);
  });

  it("rejects a request with no token (404)", async () => {
    const res = await request(app).get(`/api/events/${eventId}/photos`);
    expect(res.status).toBe(404);
  });

  it("hides rejected photos", async () => {
    await guestUpload();
    await Photo.updateMany({}, { moderationStatus: "rejected" });
    const res = await authed("get", `/api/events/${eventId}/photos`, tokenA);
    expect(res.body.total).toBe(0);
  });

  it("paginates", async () => {
    await guestUpload();
    await guestUpload();
    const res = await authed("get", `/api/events/${eventId}/photos?limit=1&page=2`, tokenA);
    expect(res.body.photos).toHaveLength(1);
    expect(res.body.totalPages).toBe(2);
  });
});

describe("DELETE /api/photos/:photoId", () => {
  it("lets the owner delete a photo", async () => {
    const up = await guestUpload();
    const id = up.body.photos[0]._id;
    const res = await authed("delete", `/api/photos/${id}`, tokenA);
    expect(res.status).toBe(200);
    expect(await Photo.countDocuments({ event: eventId })).toBe(0);
    expect(deleteImage).toHaveBeenCalledTimes(1);
  });

  it("does not let a guest delete a photo (401)", async () => {
    const up = await guestUpload();
    const res = await request(app)
      .delete(`/api/photos/${up.body.photos[0]._id}`)
      .set("x-invite-token", inviteToken);
    expect(res.status).toBe(401);
    expect(await Photo.countDocuments({ event: eventId })).toBe(1);
  });

  it("does not let another user delete it (404)", async () => {
    const up = await guestUpload();
    const other = (
      await request(app)
        .post("/api/auth/register")
        .send({ name: "B", email: "b@example.com", password: "Password123" })
    ).body.token;
    const res = await authed("delete", `/api/photos/${up.body.photos[0]._id}`, other);
    expect(res.status).toBe(404);
    expect(await Photo.countDocuments({ event: eventId })).toBe(1);
  });

  it("deletes an event's photos when the event is deleted", async () => {
    await guestUpload();
    await guestUpload();
    const res = await authed("delete", `/api/events/${eventId}`, tokenA);
    expect(res.status).toBe(200);
    expect(await Photo.countDocuments({ event: eventId })).toBe(0);
    expect(deleteImage).toHaveBeenCalledTimes(2);
  });
});

describe("PATCH /api/photos/:photoId/moderation", () => {
  it("lets the owner hide and restore a photo", async () => {
    const up = await guestUpload();
    const id = up.body.photos[0]._id;

    const hide = await authed("patch", `/api/photos/${id}/moderation`, tokenA).send({ moderationStatus: "rejected" });
    expect(hide.status).toBe(200);
    const guestView = await request(app).get(`/api/events/${eventId}/photos`).set("x-invite-token", inviteToken);
    expect(guestView.body.total).toBe(0);

    await authed("patch", `/api/photos/${id}/moderation`, tokenA).send({ moderationStatus: "approved" });
    const again = await request(app).get(`/api/events/${eventId}/photos`).set("x-invite-token", inviteToken);
    expect(again.body.total).toBe(1);
  });

  it("lets the owner list hidden photos", async () => {
    const up = await guestUpload();
    await authed("patch", `/api/photos/${up.body.photos[0]._id}/moderation`, tokenA).send({ moderationStatus: "rejected" });
    const res = await authed("get", `/api/events/${eventId}/photos?status=rejected`, tokenA);
    expect(res.body.total).toBe(1);
  });

  it("does not let a guest see hidden photos", async () => {
    const up = await guestUpload();
    await authed("patch", `/api/photos/${up.body.photos[0]._id}/moderation`, tokenA).send({ moderationStatus: "rejected" });
    const res = await request(app).get(`/api/events/${eventId}/photos?status=rejected`).set("x-invite-token", inviteToken);
    expect(res.body.total).toBe(0);
  });

  it("does not let another user moderate (404)", async () => {
    const up = await guestUpload();
    const other = (await request(app).post("/api/auth/register").send({ name: "B", email: "b@example.com", password: "Password123" })).body.token;
    const res = await authed("patch", `/api/photos/${up.body.photos[0]._id}/moderation`, other).send({ moderationStatus: "rejected" });
    expect(res.status).toBe(404);
  });

  it("rejects an invalid status (400)", async () => {
    const up = await guestUpload();
    const res = await authed("patch", `/api/photos/${up.body.photos[0]._id}/moderation`, tokenA).send({ moderationStatus: "banana" });
    expect(res.status).toBe(400);
  });
});