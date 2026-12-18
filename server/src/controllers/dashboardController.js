import Event from "../models/Event.js";
import Photo from "../models/Photo.js";
import asyncHandler from "../utils/asyncHandler.js";

export const getStats = asyncHandler(async (req, res) => {
  const events = await Event.find({ owner: req.user._id }).select("_id status");
  const eventIds = events.map((e) => e._id);

  const [totalPhotos, recentEvents, recentPhotos] = await Promise.all([
    Photo.countDocuments({ event: { $in: eventIds }, moderationStatus: "approved" }),
    Event.find({ owner: req.user._id }).sort({ createdAt: -1 }).limit(5).select("title eventDate status"),
    Photo.find({ event: { $in: eventIds }, moderationStatus: "approved" })
      .sort({ createdAt: -1 })
      .limit(8)
      .select("event guestName secureUrl createdAt"),
  ]);

  res.json({
    success: true,
    totalEvents: events.length,
    activeEvents: events.filter((e) => e.status === "active").length,
    totalPhotos,
    recentEvents,
    recentPhotos,
  });
});