import { Router } from "express";
import {
  createEvent,
  listEvents,
  getEvent,
  updateEvent,
  deleteEvent,
} from "../controllers/eventController.js";
import validate from "../middleware/validateMiddleware.js";
import { protect } from "../middleware/authMiddleware.js";
import { createEventSchema, updateEventSchema } from "../validators/eventValidators.js";

const router = Router();

// Every event route requires a logged-in user
router.use(protect);

router.route("/").post(validate(createEventSchema), createEvent).get(listEvents);

router
  .route("/:eventId")
  .get(getEvent)
  .patch(validate(updateEventSchema), updateEvent)
  .delete(deleteEvent);

export default router;