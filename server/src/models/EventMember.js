import mongoose from "mongoose";

const eventMemberSchema = new mongoose.Schema(
  {
    event: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Event",
      required: [true, "Event is required"],
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "User is required"],
      index: true,
    },
    role: {
      type: String,
      enum: {
        values: ["owner", "admin", "member"],
        message: "Role must be owner, admin or member",
      },
      default: "member",
    },
    joinedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { timestamps: false }
);

// One membership per user per event
eventMemberSchema.index({ event: 1, user: 1 }, { unique: true });

const EventMember = mongoose.model("EventMember", eventMemberSchema);

export default EventMember;