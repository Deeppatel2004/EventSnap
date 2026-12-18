import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import InvitationPanel from "../components/events/InvitationPanel.jsx";
import PhotoGallery from "../components/gallery/PhotoGallery.jsx";
import { deleteEvent, getEvent } from "../services/eventService.js";

function EventDetailsPage() {
  const { eventId } = useParams();
  const navigate = useNavigate();
  const [event, setEvent] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getEvent(eventId)
      .then(setEvent)
      .catch((err) => setError(err.response?.data?.message || "Could not load the event."))
      .finally(() => setLoading(false));
  }, [eventId]);

  const handleDelete = async () => {
    if (!window.confirm("Delete this event? This cannot be undone.")) return;
    try {
      await deleteEvent(eventId);
      navigate("/dashboard");
    } catch (err) {
      setError(err.response?.data?.message || "Could not delete the event.");
    }
  };

  if (loading) return <p className="mx-auto max-w-3xl p-4 text-primary sm:p-8">Loading...</p>;

  if (error && !event) {
    return (
      <div className="mx-auto max-w-3xl p-4 sm:p-8">
        <p role="alert" className="text-primary">{error}</p>
        <Link to="/dashboard" className="mt-4 inline-block text-secondary-text underline">
          Back to dashboard
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl p-4 sm:p-8">
      <Link to="/dashboard" className="text-sm text-secondary-text underline">
        Back to dashboard
      </Link>
      <h1 className="mt-4 text-3xl font-bold text-primary">{event.title}</h1>
      <p className="mt-2 text-secondary-text">
        {new Date(event.eventDate).toLocaleString()}
        {event.location && ` · ${event.location}`}
      </p>
      <span className="mt-3 inline-block rounded-full bg-accent px-3 py-1 text-xs font-medium text-primary">
        {event.visibility} · {event.status}
      </span>
      {event.description && <p className="mt-4 max-w-prose text-gray-800">{event.description}</p>}

      {error && <p role="alert" className="mt-4 text-primary">{error}</p>}

      <div className="mt-8 flex flex-wrap gap-3">
        <Link
          to={`/events/${eventId}/edit`}
          className="rounded-lg bg-primary px-5 py-2 text-white hover:bg-secondary"
        >
          Edit event
        </Link>
        <button
          onClick={handleDelete}
          className="rounded-lg border border-primary px-5 py-2 text-primary hover:bg-accent/40"
        >
          Delete event
        </button>
      </div>

      <PhotoGallery eventId={eventId} canDelete />
      <InvitationPanel eventId={eventId} />
    </div>
  );
}

export default EventDetailsPage;