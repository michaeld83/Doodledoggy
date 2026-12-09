"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export function PotentialClientActions({
  id,
  name,
  status,
}: {
  id: string;
  name: string;
  status: string;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function setStatus(next: string) {
    setBusy(true);
    try {
      const res = await fetch(`/api/potential-clients/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: next }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        alert(data.error || "Update failed");
        return;
      }
      router.push("/potential-clients");
      router.refresh();
    } catch {
      alert("Update failed");
    } finally {
      setBusy(false);
    }
  }

  async function onDelete() {
    if (!confirm(`Delete potential client "${name}"? This cannot be undone.`)) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/potential-clients/${id}`, { method: "DELETE" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        alert(data.error || "Delete failed");
        return;
      }
      router.push("/potential-clients");
      router.refresh();
    } catch {
      alert("Delete failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-wrap gap-2">
      {status === "ARCHIVED" ? (
        <button type="button" className="btn-secondary" disabled={busy} onClick={() => setStatus("ACTIVE")}>
          Restore
        </button>
      ) : (
        <>
          <button type="button" className="btn-secondary" disabled={busy} onClick={() => setStatus("ARCHIVED")}>
            Archive
          </button>
          {status !== "CONVERTED" && (
            <button type="button" className="btn-secondary" disabled={busy} onClick={() => setStatus("CONVERTED")}>
              Mark converted
            </button>
          )}
          {status === "CONVERTED" && (
            <button type="button" className="btn-secondary" disabled={busy} onClick={() => setStatus("ACTIVE")}>
              Back to active
            </button>
          )}
        </>
      )}
      <button type="button" className="btn-danger" disabled={busy} onClick={onDelete}>
        {busy ? "Working…" : "Delete"}
      </button>
    </div>
  );
}
