import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import PhotoGallery from "../components/gallery/PhotoGallery.jsx";
import { fetchInvitation, uploadPhotos } from "../services/eventService.js";

function InvitationPage() {
  const { token } = useParams();
  const [invite, setInvite] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  const [files, setFiles] = useState([]);
  const [guestName, setGuestName] = useState("");
  const [uploading, setUploading] = useState(false);
  const [uploadMsg, setUploadMsg] = useState({ type: "", text: "" });
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    fetchInvitation(token)
      .then(setInvite)
      .catch((err) =>
        setError(
          err.response?.status === 429
            ? "Too many attempts. Please wait a few minutes and try again."
            : "This invitation is invalid or has expired."
        )
      )
      .finally(() => setLoading(false));
  }, [token]);

  const handleUpload = async (e) => {
    e.preventDefault();
    if (files.length === 0) return;
    setUploading(true);
    setUploadMsg({ type: "", text: "" });
    try {
      const photos = await uploadPhotos(invite.event._id, files, {
        inviteToken: token,
        guestName,
      });
      setUploadMsg({ type: "ok", text: `Uploaded ${photos.length} photo(s). Thank you!` });
      setFiles([]);
      setRefreshKey((k) => k + 1);
    } catch (err) {
      setUploadMsg({
        type: "error",
        text: err.response?.data?.message || "Upload failed. Please try again.",
      });
    } finally {
      setUploading(false);
    }
  };

  if (loading) return <p className="p-8 text-primary">Checking invitation...</p>;

  if (error) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-cream p-8 text-center">
        <h1 className="text-2xl font-bold text-primary">Invitation unavailable</h1>
        <p role="alert" className="mt-2 text-secondary-text">{error}</p>
        <Link to="/" className="mt-6 text-secondary-text underline">Go to EventSnap</Link>
      </div>
    );
  }

  const { event, role } = invite;

  return (
    <div className="flex min-h-screen items-center justify-center bg-cream p-4">
      <div className="w-full max-w-md rounded-xl bg-white p-6 shadow">
        <p className="text-sm text-secondary-text">You are invited to</p>
        <h1 className="mt-1 text-3xl font-bold text-primary">{event.title}</h1>
        <p className="mt-2 text-secondary-text">
          {new Date(event.eventDate).toLocaleString()}
          {event.location && ` · ${event.location}`}
        </p>
        {event.description && <p className="mt-4 text-gray-800">{event.description}</p>}
        <span className="mt-4 inline-block rounded-full bg-accent px-3 py-1 text-xs font-medium text-primary">
          {role === "contributor" ? "You can upload and view photos" : "You can view photos"}
        </span>

        {role === "contributor" && (
          <form onSubmit={handleUpload} className="mt-6 space-y-3">
            <div>
              <label htmlFor="guestName" className="block text-sm font-medium text-primary">
                Your name (optional)
              </label>
              <input
                id="guestName"
                maxLength={50}
                value={guestName}
                onChange={(e) => setGuestName(e.target.value)}
                className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2"
              />
            </div>
            <div>
              <label htmlFor="photos" className="block text-sm font-medium text-primary">
                Photos (up to 10, 10 MB each)
              </label>
              <input
                id="photos"
                type="file"
                multiple
                accept="image/jpeg,image/png,image/webp,image/heic"
                onChange={(e) => setFiles(Array.from(e.target.files))}
                className="mt-1 w-full text-sm"
              />
            </div>
            {uploadMsg.text && (
              <p
                role="alert"
                className={`rounded-lg p-3 text-sm ${
                  uploadMsg.type === "ok" ? "bg-cream text-primary" : "bg-accent/40 text-primary"
                }`}
              >
                {uploadMsg.text}
              </p>
            )}
            <button
              type="submit"
              disabled={uploading || files.length === 0}
              className="w-full rounded-lg bg-primary py-2 text-white hover:bg-secondary disabled:opacity-60"
            >
              {uploading ? "Uploading..." : `Upload ${files.length || ""} photo(s)`}
            </button>
          </form>
        )}

        <PhotoGallery eventId={event._id} inviteToken={token} refreshKey={refreshKey} />
      </div>
    </div>
  );
}

export default InvitationPage;