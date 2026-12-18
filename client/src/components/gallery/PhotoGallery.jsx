import { useCallback, useEffect, useState } from "react";
import { listPhotos, deletePhoto, setPhotoModeration } from "../../services/eventService.js";

// Cloudinary lets us ask for a smaller, optimized copy through the URL
const thumb = (url) =>
  url.replace("/upload/", "/upload/w_400,h_400,c_fill,q_auto,f_auto/");
const large = (url) => url.replace("/upload/", "/upload/q_auto,f_auto/");
// f_jpg forces a JPEG that every device can open; q_auto:best keeps quality high
const download = (url) =>
  url.replace("/upload/", "/upload/fl_attachment,f_jpg,q_auto:best/");

function PhotoGallery({ eventId, inviteToken, refreshKey = 0, canDelete = false }) {
  const [photos, setPhotos] = useState([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selected, setSelected] = useState(null);
  const [view, setView] = useState("approved"); // "approved" or "rejected"

  const load = useCallback(
    async (pageToLoad, replace) => {
      setLoading(true);
      setError("");
      try {
        const data = await listPhotos(eventId, {
          page: pageToLoad,
          inviteToken,
          status: view === "rejected" ? "rejected" : undefined,
        });
        setPhotos((prev) => (replace ? data.photos : [...prev, ...data.photos]));
        setPage(data.page);
        setTotalPages(data.totalPages);
      } catch (err) {
        setError(err.response?.data?.message || "Could not load photos.");
      } finally {
        setLoading(false);
      }
    },
    [eventId, inviteToken, view]
  );

  useEffect(() => {
    load(1, true);
  }, [load, refreshKey]);

  // Close the preview with the Escape key
  useEffect(() => {
    if (!selected) return;
    const onKey = (e) => e.key === "Escape" && setSelected(null);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [selected]);

  const handleDelete = async () => {
    if (!window.confirm("Delete this photo for everyone? This cannot be undone.")) return;
    try {
      await deletePhoto(selected._id);
      setPhotos((prev) => prev.filter((p) => p._id !== selected._id));
      setSelected(null);
    } catch (err) {
      setError(err.response?.data?.message || "Could not delete the photo.");
      setSelected(null);
    }
  };

  const handleModerate = async () => {
    const next = view === "approved" ? "rejected" : "approved";
    try {
      await setPhotoModeration(selected._id, next);
      setPhotos((prev) => prev.filter((p) => p._id !== selected._id));
      setSelected(null);
    } catch (err) {
      setError(err.response?.data?.message || "Could not update the photo.");
      setSelected(null);
    }
  };

  return (
    <section className="mt-8">
      <h2 className="text-xl font-semibold text-primary">Photos</h2>

      {canDelete && (
        <div className="mt-3 flex gap-2">
          {["approved", "rejected"].map((v) => (
            <button
              key={v}
              onClick={() => setView(v)}
              aria-pressed={view === v}
              className={`rounded-lg px-3 py-1 text-sm ${
                view === v ? "bg-primary text-white" : "border border-primary text-primary"
              }`}
            >
              {v === "approved" ? "Visible" : "Hidden"}
            </button>
          ))}
        </div>
      )}

      {error && (
        <p role="alert" className="mt-3 rounded-lg bg-accent/40 p-3 text-sm text-primary">
          {error}
        </p>
      )}

      {!loading && !error && photos.length === 0 && (
        <p className="mt-3 text-sm text-gray-700">
          {view === "rejected" ? "No hidden photos." : "No photos yet. Be the first to share one."}
        </p>
      )}

      <ul className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
        {photos.map((p) => (
          <li key={p._id}>
            <button
              onClick={() => setSelected(p)}
              className="block w-full overflow-hidden rounded-lg focus:outline-none focus:ring-2 focus:ring-secondary"
              aria-label={`Open photo${p.guestName ? ` by ${p.guestName}` : ""}`}
            >
              <img src={thumb(p.secureUrl)} alt="" loading="lazy" className="aspect-square w-full object-cover" />
            </button>
          </li>
        ))}
      </ul>

      {loading && <p className="mt-3 text-sm text-primary">Loading photos...</p>}

      {!loading && page < totalPages && (
        <button
          onClick={() => load(page + 1, false)}
          className="mt-4 rounded-lg border border-primary px-4 py-2 text-sm text-primary hover:bg-accent/40"
        >
          Load more
        </button>
      )}

      {selected && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Photo preview"
          className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-black/80 p-4"
          onClick={() => setSelected(null)}
        >
          <img
            src={large(selected.secureUrl)}
            alt={selected.caption || "Event photo"}
            className="max-h-[75vh] max-w-full rounded-lg"
            onClick={(e) => e.stopPropagation()}
          />
          <p className="mt-2 text-sm text-white">
            {selected.guestName ? `By ${selected.guestName} · ` : ""}
            {new Date(selected.createdAt).toLocaleString()}
          </p>
          <div className="mt-3 flex flex-wrap justify-center gap-3" onClick={(e) => e.stopPropagation()}>
            <a
              href={download(selected.secureUrl)}
              className="rounded-lg bg-primary px-4 py-2 text-sm text-white hover:bg-secondary"
            >
              Download
            </a>
            {canDelete && (
              <button
                onClick={handleModerate}
                className="rounded-lg bg-white px-4 py-2 text-sm text-primary"
              >
                {view === "approved" ? "Hide" : "Restore"}
              </button>
            )}
            {canDelete && (
              <button
                onClick={handleDelete}
                className="rounded-lg bg-white px-4 py-2 text-sm text-primary"
              >
                Delete
              </button>
            )}
            <button
              onClick={() => setSelected(null)}
              className="rounded-lg bg-white px-4 py-2 text-sm text-primary"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </section>
  );
}

export default PhotoGallery;