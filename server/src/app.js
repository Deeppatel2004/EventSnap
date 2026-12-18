import express from "express";
import cors from "cors";
import mongoose from "mongoose";
import authRoutes from "./routes/authRoutes.js";
import { notFound, errorHandler } from "./middleware/errorMiddleware.js";
import eventRoutes from "./routes/eventRoutes.js";
import invitationRoutes from "./routes/invitationRoutes.js";
import photoRoutes from "./routes/photoRoutes.js";
import photoManageRoutes from "./routes/photoManageRoutes.js";
import dashboardRoutes from "./routes/dashboardRoutes.js";
const app = express();

app.use(
  cors({
    origin: process.env.CLIENT_URL,
  })
);

// Let Express read JSON request bodies (must come before the routes)
app.use(express.json());
app.use("/api/photos", photoManageRoutes);
app.use("/api/dashboard", dashboardRoutes);
app.get("/api/health", (req, res) => {
  const dbConnected = mongoose.connection.readyState === 1;

  res.status(dbConnected ? 200 : 503).json({
    status: dbConnected ? "ok" : "degraded",
    message: "EventSnap API is running",
    database: dbConnected ? "connected" : "disconnected",
  });
});

app.use("/api/auth", authRoutes);
app.use("/api/events/:eventId/photos", photoRoutes);   // BEFORE eventRoutes
app.use("/api/events", eventRoutes);
app.use("/api/invitations", invitationRoutes);
// Must stay LAST: unknown routes, then the error handler
app.use(notFound);
app.use(errorHandler);

export default app;