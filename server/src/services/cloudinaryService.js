import cloudinary from "../config/cloudinary.js";

// Upload one in-memory image buffer to a per-event folder.
export const uploadImageBuffer = (buffer, eventId) =>
  new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder: `eventsnap/events/${eventId}`,
        resource_type: "image",
        // Strip location and camera data from guest photos
        transformation: [{ flags: "strip_profile" }],
      },
      (error, result) => (error ? reject(error) : resolve(result))
    );
    stream.end(buffer);
  });

export const deleteImage = (publicId) =>
  cloudinary.uploader.destroy(publicId, { resource_type: "image" });