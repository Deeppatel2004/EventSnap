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
import { createInvitationSchema } from "../validators/invitationValidators.js";
import { createEventInvitation, listEventInvitations } from "../controllers/invitationController.js";

const router = Router();

// Every event route requires a logged-in user
router.use(protect);

router.route("/").post(validate(createEventSchema), createEvent).get(listEvents);

router
  .route("/:eventId")
  .get(getEvent)
  .patch(validate(updateEventSchema), updateEvent)
  .delete(deleteEvent);
  
  router
  .route("/:eventId/invitations")
  .post(validate(createInvitationSchema), createEventInvitation)
  .get(listEventInvitations);

export default router;