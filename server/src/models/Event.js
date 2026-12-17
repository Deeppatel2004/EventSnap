import mongoose from "mongoose";

const eventSchema = new mongoose.Schema(
  {
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Event owner is required"],
    },
    title: {
      type: String,
      required: [true, "Event title is required"],
      trim: true,
      maxlength: [100, "Title cannot be longer than 100 characters"],
    },
    description: {
      type: String,
      trim: true,
      maxlength: [1000, "Description cannot be longer than 1000 characters"],
      default: "",
    },
    eventDate: {
      type: Date,
      required: [true, "Event date is required"],
    },
    location: {
      type: String,
      trim: true,
      maxlength: [200, "Location cannot be longer than 200 characters"],
      default: "",
    },
    coverImage: {
      url: { type: String, default: "" },
      publicId: { type: String, default: "" },
    },
    visibility: {
      type: String,
      enum: {
        values: ["public", "private"],
        message: "Visibility must be public or private",
      },
      default: "private",
    },
    uploadDeadline: {
      type: Date,
      default: null,
    },
    status: {
      type: String,
      enum: {
        values: ["active", "completed", "archived"],
        message: "Status must be active, completed or archived",
      },
      default: "active",
    },
  },
  { timestamps: true }
);

// Fast lookup for "my events, newest first"
eventSchema.index({ owner: 1, createdAt: -1 });

const Event = mongoose.model("Event", eventSchema);

export default Event;