import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import FormField from "../components/common/FormField.jsx";
import { getEvent, updateEvent } from "../services/eventService.js";

// Convert an ISO date to the "YYYY-MM-DDTHH:mm" local format datetime-local needs
const toLocalInput = (iso) => {
  const d = new Date(iso);
  const offsetMs = d.getTimezoneOffset() * 60000;
  return new Date(d.getTime() - offsetMs).toISOString().slice(0, 16);
};

const fieldClass =
  "mt-1 w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-gray-900 focus:border-secondary focus:outline-none focus:ring-2 focus:ring-accent";

function EditEventPage() {
  const { eventId } = useParams();
  const navigate = useNavigate();
  const [form, setForm] = useState(null);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    getEvent(eventId)
      .then((event) =>
        setForm({
          title: event.title,
          description: event.description || "",
          eventDate: toLocalInput(event.eventDate),
          location: event.location || "",
          visibility: event.visibility,
          status: event.status,
        })
      )
      .catch((err) => setError(err.response?.data?.message || "Could not load the event."));
  }, [eventId]);

  const handleChange = (e) =>
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      await updateEvent(eventId, {
        ...form,
        eventDate: new Date(form.eventDate).toISOString(),
      });
      navigate(`/events/${eventId}`);
    } catch (err) {
      setError(err.response?.data?.message || "Could not save changes.");
    } finally {
      setSubmitting(false);
    }
  };

  if (!form && !error) return <p className="mx-auto max-w-3xl p-4 text-primary sm:p-8">Loading...</p>;

  if (!form) {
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
    <div className="flex items-center justify-center p-4 py-10">
      <form onSubmit={handleSubmit} className="w-full max-w-md space-y-4 rounded-xl bg-white p-6 shadow">
        <h1 className="text-2xl font-bold text-primary">Edit event</h1>

        {error && (
          <p role="alert" className="rounded-lg bg-accent/40 p-3 text-sm text-primary">
            {error}
          </p>
        )}

        <FormField label="Title" id="title" name="title" value={form.title} onChange={handleChange} required maxLength={100} />

        <div>
          <label htmlFor="description" className="block text-sm font-medium text-primary">Description</label>
          <textarea id="description" name="description" rows={3} maxLength={1000} value={form.description} onChange={handleChange} className={fieldClass} />
        </div>

        <FormField label="Date and time" id="eventDate" name="eventDate" type="datetime-local" value={form.eventDate} onChange={handleChange} required />
        <FormField label="Location" id="location" name="location" value={form.location} onChange={handleChange} maxLength={200} />

        <div>
          <label htmlFor="visibility" className="block text-sm font-medium text-primary">Visibility</label>
          <select id="visibility" name="visibility" value={form.visibility} onChange={handleChange} className={fieldClass}>
            <option value="private">Private (invited guests only)</option>
            <option value="public">Public</option>
          </select>
        </div>

        <div>
          <label htmlFor="status" className="block text-sm font-medium text-primary">Status</label>
          <select id="status" name="status" value={form.status} onChange={handleChange} className={fieldClass}>
            <option value="active">Active</option>
            <option value="completed">Completed</option>
            <option value="archived">Archived</option>
          </select>
        </div>

        <button type="submit" disabled={submitting} className="w-full rounded-lg bg-primary py-2 text-white hover:bg-secondary disabled:opacity-60">
          {submitting ? "Saving..." : "Save changes"}
        </button>

        <Link to={`/events/${eventId}`} className="block text-center text-sm text-secondary-text underline">
          Cancel
        </Link>
      </form>
    </div>
  );
}

export default EditEventPage;