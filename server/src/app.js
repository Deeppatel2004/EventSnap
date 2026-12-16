import express from "express";
import cors from "cors";

const app = express();

// Allow the React frontend to call this API
app.use(
  cors({
    origin: process.env.CLIENT_URL,
  })
);

// Let Express read JSON request bodies
app.use(express.json());

// Health check: confirms the server is running
app.get("/api/health", (req, res) => {
  res.json({
    status: "ok",
    message: "EventSnap API is running",
  });
});

export default app;