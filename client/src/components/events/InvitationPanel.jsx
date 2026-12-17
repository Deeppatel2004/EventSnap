import { useCallback, useEffect, useState } from "react";
import {
  createInvitation,
  listInvitations,
  revokeInvitation,
} from "../../services/eventService.js";

const fieldClass =
  "mt-1 w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-gray-900 focus:border-secondary focus:outline-none focus:ring-2 focus:ring-accent";

const statusOf = (inv) => {
  if (inv.revokedAt) return "Revoked";
  if (inv.expiresAt && new Date(inv.expiresAt) <= new Date()) return "Expired";
  if (inv.maxUses !== null && inv.usedCount >= inv.maxUses) return "Used up";
  return "Active";
};

function InvitationPanel({ eventId }) {
  const [invitations, setInvitations] = useState([]);
  const [fresh, setFresh] = useState(null); // { url, qrCode } shown only once
  const [options, setOptions] = useState({ role: "contributor", expiresAt: "", maxUses: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);

  const load = useCallback(() => {
    listInvitations(eventId)
      .then(setInvitations)
      .catch(() => setError("Could not load invitations."));
  }, [eventId]);

  useEffect(() => {
    load();
  }, [load]);

  const handleChange = (e) =>
    setOptions((prev) => ({ ...prev, [e.target.name]: e.target.value }));

  const handleCreate = async (e) => {
    e.preventDefault();
    setError("");
    setCopied(false);
    setBusy(true);
    try {
      const body = { role: options.role };
      if (options.expiresAt) body.expiresAt = new Date(options.expiresAt).toISOString();
      if (options.maxUses) body.maxUses = Number(options.maxUses);
      const result = await createInvitation(eventId, body);
      setFresh({ url: result.url, qrCode: result.qrCode });
      load();
    } catch (err) {
      setError(err.response?.data?.message || "Could not create the invitation.");
    } finally {
      setBusy(false);
    }
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(fresh.url);
      setCopied(true);
    } catch {
      setError("Could not copy. Select the link and copy it manually.");
    }
  };

  const handleRevoke = async (id) => {
    if (!window.confirm("Revoke this invitation? The link will stop working.")) return;
    try {
      await revokeInvitation(id);
      load();
    } catch (err) {
      setError(err.response?.data?.message || "Could not revoke the invitation.");
    }
  };

  return (
    <section className="mt-10 max-w-2xl rounded-xl bg-white p-6 shadow">
      <h2 className="text-xl font-semibold text-primary">Invite guests</h2>

      {error && (
        <p role="alert" className="mt-3 rounded-lg bg-accent/40 p-3 text-sm text-primary">
          {error}
        </p>
      )}

      <form onSubmit={handleCreate} className="mt-4 grid gap-4 sm:grid-cols-3">
        <div>
          <label htmlFor="role" className="block text-sm font-medium text-primary">Guest can</label>
          <select id="role" name="role" value={options.role} onChange={handleChange} className={fieldClass}>
            <option value="contributor">Upload and view</option>
            <option value="viewer">View only</option>
          </select>
        </div>
        <div>
          <label htmlFor="expiresAt" className="block text-sm font-medium text-primary">Expires (optional)</label>
          <input id="expiresAt" name="expiresAt" type="datetime-local" value={options.expiresAt} onChange={handleChange} className={fieldClass} />
        </div>
        <div>
          <label htmlFor="maxUses" className="block text-sm font-medium text-primary">Max uses (optional)</label>
          <input id="maxUses" name="maxUses" type="number" min="1" max="10000" value={options.maxUses} onChange={handleChange} className={fieldClass} />
        </div>
        <button type="submit" disabled={busy} className="rounded-lg bg-primary py-2 text-white hover:bg-secondary disabled:opacity-60 sm:col-span-3">
          {busy ? "Creating..." : "Create invitation link"}
        </button>
      </form>

      {fresh && (
        <div className="mt-6 rounded-lg bg-cream p-4">
          <p className="text-sm font-medium text-primary">
            Copy this link now. For security it cannot be shown again.
          </p>
          <input readOnly value={fresh.url} onFocus={(e) => e.target.select()} aria-label="Invitation link" className={fieldClass} />
          <button onClick={handleCopy} className="mt-2 rounded-lg border border-primary px-4 py-1 text-sm text-primary hover:bg-accent/40">
            {copied ? "Copied" : "Copy link"}
          </button>
          <img src={fresh.qrCode} alt="QR code for the invitation link" className="mt-4 h-40 w-40" />
        </div>
      )}

      <h3 className="mt-8 font-semibold text-primary">Existing invitations</h3>
      {invitations.length === 0 ? (
        <p className="mt-2 text-sm text-gray-700">No invitations yet.</p>
      ) : (
        <ul className="mt-2 divide-y divide-gray-200">
          {invitations.map((inv) => {
            const status = statusOf(inv);
            return (
              <li key={inv._id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
                <div>
                  <span className="rounded-full bg-accent px-2 py-0.5 text-xs font-medium text-primary">{status}</span>
                  <span className="ml-2 text-gray-800">
                    {inv.role} · used {inv.usedCount}{inv.maxUses !== null && ` of ${inv.maxUses}`}
                  </span>
                  <p className="text-xs text-gray-600">
                    {inv.expiresAt ? `Expires ${new Date(inv.expiresAt).toLocaleString()}` : "Never expires"}
                  </p>
                </div>
                {status === "Active" && (
                  <button onClick={() => handleRevoke(inv._id)} className="text-primary underline">
                    Revoke
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

export default InvitationPanel;