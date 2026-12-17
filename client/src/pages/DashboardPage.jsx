import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import useAuth from "../hooks/useAuth.js";
import { listEvents } from "../services/eventService.js";

function DashboardPage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    listEvents()
      .then(setEvents)
      .catch(() => setError("Could not load your events."))
      .finally(() => setLoading(false));
  }, []);

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  return (
    <div className="min-h-screen bg-cream p-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-primary">Dashboard</h1>
          <p className="mt-1 text-secondary">Welcome, {user?.name}</p>
        </div>
        <div className="flex gap-3">
          <Link to="/events/new" className="rounded-lg bg-primary px-5 py-2 text-white hover:bg-secondary">
            Create event
          </Link>
          <button onClick={handleLogout} className="rounded-lg border border-primary px-5 py-2 text-primary hover:bg-accent/40">
            Log out
          </button>
        </div>
      </div>

      <h2 className="mt-8 text-xl font-semibold text-primary">Your events</h2>

      {loading && <p className="mt-4 text-primary">Loading...</p>}
      {error && <p role="alert" className="mt-4 text-primary">{error}</p>}

      {!loading && !error && events.length === 0 && (
        <p className="mt-4 text-gray-700">You have no events yet. Create your first one.</p>
      )}

      <ul className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {events.map((event) => (
          <li key={event._id}>
            <Link to={`/events/${event._id}`} className="block rounded-xl bg-white p-4 shadow hover:ring-2 hover:ring-accent">
              <h3 className="font-semibold text-primary">{event.title}</h3>
              <p className="mt-1 text-sm text-secondary">{new Date(event.eventDate).toLocaleDateString()}</p>
              {event.location && <p className="text-sm text-gray-600">{event.location}</p>}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default DashboardPage;