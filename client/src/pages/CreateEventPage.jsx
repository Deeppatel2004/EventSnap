import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import FormField from "../components/common/FormField.jsx";
import { createEvent } from "../services/eventService.js";

function CreateEventPage() {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    title: "",
    description: "",
    eventDate: "",
    location: "",
    visibility: "private",
  });
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (e) =>
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const event = await createEvent({
        ...form,
        // datetime-local gives a local time; convert to a full ISO date
        eventDate: new Date(form.eventDate).toISOString(),
      });
      navigate(`/events/${event._id}`);
    } catch (err) {
      setError(err.response?.data?.message || "Could not create the event.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-cream p-4">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-md space-y-4 rounded-xl bg-white p-6 shadow"
      >
        <h1 className="text-2xl font-bold text-primary">Create event</h1>

        {error && (
          <p role="alert" className="rounded-lg bg-accent/40 p-3 text-sm text-primary">
            {error}
          </p>
        )}

        <FormField label="Title" id="title" name="title" value={form.title} onChange={handleChange} required maxLength={100} />

        <div>
          <label htmlFor="description" className="block text-sm font-medium text-primary">
            Description
          </label>
          <textarea
            id="description"
            name="description"
            rows={3}
            maxLength={1000}
            value={form.description}
            onChange={handleChange}
            className="mt-1 w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-gray-900 focus:border-secondary focus:outline-none focus:ring-2 focus:ring-accent"
          />
        </div>

        <FormField label="Date and time" id="eventDate" name="eventDate" type="datetime-local" value={form.eventDate} onChange={handleChange} required />
        <FormField label="Location" id="location" name="location" value={form.location} onChange={handleChange} maxLength={200} />

        <div>
          <label htmlFor="visibility" className="block text-sm font-medium text-primary">
            Visibility
          </label>
          <select
            id="visibility"
            name="visibility"
            value={form.visibility}
            onChange={handleChange}
            className="mt-1 w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-gray-900 focus:border-secondary focus:outline-none focus:ring-2 focus:ring-accent"
          >
            <option value="private">Private (invited guests only)</option>
            <option value="public">Public</option>
          </select>
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="w-full rounded-lg bg-primary py-2 text-white hover:bg-secondary disabled:opacity-60"
        >
          {submitting ? "Creating..." : "Create event"}
        </button>

        <Link to="/dashboard" className="block text-center text-sm text-secondary underline">
          Cancel
        </Link>
      </form>
    </div>
  );
}

export default CreateEventPage;