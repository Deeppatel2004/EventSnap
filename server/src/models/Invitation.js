import mongoose from "mongoose";

const invitationSchema = new mongoose.Schema(
  {
    event: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Event",
      required: [true, "Event is required"],
      index: true,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Creator is required"],
    },
    tokenHash: {
      type: String,
      required: [true, "Token hash is required"],
      unique: true,
      select: false,
    },
    role: {
      type: String,
      enum: {
        values: ["contributor", "viewer"],
        message: "Role must be contributor or viewer",
      },
      default: "contributor",
    },
    expiresAt: {
      type: Date,
      default: null,
    },
    maxUses: {
      type: Number,
      min: [1, "maxUses must be at least 1"],
      default: null,
    },
    usedCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    revokedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

// Delete invitation documents 30 days after they expire.
// Invitations with expiresAt = null are never removed by this rule.
invitationSchema.index(
  { expiresAt: 1 },
  { expireAfterSeconds: 60 * 60 * 24 * 30 }
);

const Invitation = mongoose.model("Invitation", invitationSchema);

export default Invitation;