import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { fetchInvitation } from "../services/eventService.js";

function InvitationPage() {
  const { token } = useParams();
  const [invite, setInvite] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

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

  if (loading) return <p className="p-8 text-primary">Checking invitation...</p>;

  if (error) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-cream p-8 text-center">
        <h1 className="text-2xl font-bold text-primary">Invitation unavailable</h1>
        <p role="alert" className="mt-2 text-secondary">{error}</p>
        <Link to="/" className="mt-6 text-secondary underline">Go to EventSnap</Link>
      </div>
    );
  }

  const { event, role } = invite;

  return (
    <div className="flex min-h-screen items-center justify-center bg-cream p-4">
      <div className="w-full max-w-md rounded-xl bg-white p-6 shadow">
        <p className="text-sm text-secondary">You are invited to</p>
        <h1 className="mt-1 text-3xl font-bold text-primary">{event.title}</h1>
        <p className="mt-2 text-secondary">
          {new Date(event.eventDate).toLocaleString()}
          {event.location && ` · ${event.location}`}
        </p>
        {event.description && <p className="mt-4 text-gray-800">{event.description}</p>}
        <span className="mt-4 inline-block rounded-full bg-accent px-3 py-1 text-xs font-medium text-primary">
          {role === "contributor" ? "You can upload and view photos" : "You can view photos"}
        </span>
        <p className="mt-6 rounded-lg bg-cream p-3 text-sm text-gray-700">
          Photo uploading is coming in the next update.
        </p>
      </div>
    </div>
  );
}

export default InvitationPage;