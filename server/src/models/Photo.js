import mongoose from "mongoose";

const photoSchema = new mongoose.Schema(
  {
    event: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Event",
      required: [true, "Event is required"],
    },
    uploader: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    invitation: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Invitation",
      default: null,
      index: true,
    },
    guestName: {
      type: String,
      trim: true,
      maxlength: [50, "Name cannot be longer than 50 characters"],
      default: "",
    },
    publicId: {
      type: String,
      required: [true, "Cloudinary public ID is required"],
      unique: true,
    },
    secureUrl: {
      type: String,
      required: [true, "Image URL is required"],
    },
    originalFileName: {
      type: String,
      trim: true,
      maxlength: [255, "File name is too long"],
      default: "",
    },
    mimeType: {
      type: String,
      required: [true, "File type is required"],
      enum: {
        values: ["image/jpeg", "image/png", "image/webp", "image/heic"],
        message: "Unsupported image type",
      },
    },
    size: {
      type: Number,
      required: [true, "File size is required"],
      min: [1, "File size must be at least 1 byte"],
    },
    width: { type: Number, default: null },
    height: { type: Number, default: null },
    caption: {
      type: String,
      trim: true,
      maxlength: [300, "Caption cannot be longer than 300 characters"],
      default: "",
    },
    moderationStatus: {
      type: String,
      enum: {
        values: ["approved", "pending", "rejected"],
        message: "Moderation status must be approved, pending or rejected",
      },
      default: "approved",
    },
  },
  { timestamps: true }
);

// Gallery query: one event's photos, filtered by status, newest first
photoSchema.index({ event: 1, moderationStatus: 1, createdAt: -1 });

const Photo = mongoose.model("Photo", photoSchema);

export default Photo;