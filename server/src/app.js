import express from "express";
import cors from "cors";
import helmet from "helmet";
import mongoose from "mongoose";
import authRoutes from "./routes/authRoutes.js";
import eventRoutes from "./routes/eventRoutes.js";
import invitationRoutes from "./routes/invitationRoutes.js";
import photoRoutes from "./routes/photoRoutes.js";
import photoManageRoutes from "./routes/photoManageRoutes.js";
import dashboardRoutes from "./routes/dashboardRoutes.js";
import { notFound, errorHandler } from "./middleware/errorMiddleware.js";

const app = express();

// Render sits behind a proxy; trust the first hop so rate limiting sees real client IPs
app.set("trust proxy", 1);

app.use(helmet());

const allowedOrigins = (process.env.CLIENT_URL || "")
  .split(",")
  .map((o) => o.trim())
  .filter(Boolean);

app.use(
  cors({
    origin: (origin, callback) => {
      // Allow tools like curl (no origin) and the listed frontends
      if (!origin || allowedOrigins.includes(origin)) return callback(null, true);
      callback(new Error("Not allowed by CORS"));
    },
  })
);

app.use(express.json());

app.get("/api/health", (req, res) => {
  const dbConnected = mongoose.connection.readyState === 1;

  res.status(dbConnected ? 200 : 503).json({
    status: dbConnected ? "ok" : "degraded",
    message: "EventSnap API is running",
    database: dbConnected ? "connected" : "disconnected",
  });
});

app.use("/api/auth", authRoutes);
// Photo upload/list must come BEFORE eventRoutes, which requires login for everything
app.use("/api/events/:eventId/photos", photoRoutes);
app.use("/api/events", eventRoutes);
app.use("/api/invitations", invitationRoutes);
app.use("/api/photos", photoManageRoutes);
app.use("/api/dashboard", dashboardRoutes);

// Must stay LAST: unknown routes, then the error handler
app.use(notFound);
app.use(errorHandler);

export default app;