import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import useAuth from "../hooks/useAuth.js";
import { fetchDashboardStats, listEvents } from "../services/eventService.js";

const thumb = (url) => url.replace("/upload/", "/upload/w_200,h_200,c_fill,q_auto,f_auto/");

function StatCard({ label, value }) {
  return (
    <div className="rounded-xl bg-white p-4 shadow">
      <p className="text-sm text-secondary">{label}</p>
      <p className="mt-1 text-3xl font-bold text-primary">{value}</p>
    </div>
  );
}

function DashboardPage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [stats, setStats] = useState(null);
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    Promise.all([fetchDashboardStats(), listEvents()])
      .then(([s, e]) => {
        setStats(s);
        setEvents(e);
      })
      .catch(() => setError("Could not load your dashboard."))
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

      {loading && <p className="mt-6 text-primary">Loading...</p>}
      {error && <p role="alert" className="mt-6 text-primary">{error}</p>}

      {stats && (
        <section className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <StatCard label="Total events" value={stats.totalEvents} />
          <StatCard label="Active events" value={stats.activeEvents} />
          <StatCard label="Total photos" value={stats.totalPhotos} />
        </section>
      )}

      {stats && stats.recentPhotos.length > 0 && (
        <section className="mt-8">
          <h2 className="text-xl font-semibold text-primary">Recent uploads</h2>
          <ul className="mt-3 grid grid-cols-4 gap-2 sm:grid-cols-8">
            {stats.recentPhotos.map((p) => (
              <li key={p._id}>
                <Link to={`/events/${p.event}`}>
                  <img src={thumb(p.secureUrl)} alt="" loading="lazy" className="aspect-square w-full rounded-lg object-cover" />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <h2 className="mt-8 text-xl font-semibold text-primary">Your events</h2>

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
              <span className="mt-2 inline-block rounded-full bg-accent px-2 py-0.5 text-xs text-primary">{event.status}</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default DashboardPage;