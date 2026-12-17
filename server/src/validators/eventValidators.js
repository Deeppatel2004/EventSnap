import { z } from "zod";

const baseFields = {
  title: z.string().trim().min(1, "Title is required").max(100, "Title is too long"),
  description: z.string().trim().max(1000, "Description is too long"),
  eventDate: z.coerce.date({ error: "A valid event date is required" }),
  location: z.string().trim().max(200, "Location is too long"),
  visibility: z.enum(["public", "private"], {
    error: "Visibility must be public or private",
  }),
  uploadDeadline: z.coerce.date({ error: "Upload deadline must be a valid date" }).nullable(),
  status: z.enum(["active", "completed", "archived"], {
    error: "Status must be active, completed or archived",
  }),
};

export const createEventSchema = z.object({
  title: baseFields.title,
  eventDate: baseFields.eventDate,
  description: baseFields.description.optional(),
  location: baseFields.location.optional(),
  visibility: baseFields.visibility.optional(),
  uploadDeadline: baseFields.uploadDeadline.optional(),
});

export const updateEventSchema = z
  .object({
    title: baseFields.title.optional(),
    eventDate: baseFields.eventDate.optional(),
    description: baseFields.description.optional(),
    location: baseFields.location.optional(),
    visibility: baseFields.visibility.optional(),
    uploadDeadline: baseFields.uploadDeadline.optional(),
    status: baseFields.status.optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "Provide at least one field to update",
  });