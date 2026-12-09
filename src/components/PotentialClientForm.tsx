"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  BREED_OPTIONS,
  EYE_OPTIONS,
  SEX_OPTIONS,
  type PotentialClientData,
  type PotentialClientBoolKey,
} from "@/lib/potential-client";

function CheckGroup({
  legend,
  hint,
  options,
  client,
}: {
  legend: string;
  hint?: string;
  options: readonly { key: PotentialClientBoolKey; label: string }[];
  client?: PotentialClientData;
}) {
  return (
    <fieldset>
      <legend className="label">{legend}</legend>
      {hint && <p className="mb-2 text-xs text-[var(--muted)]">{hint}</p>}
      <div className="grid gap-2 sm:grid-cols-2">
        {options.map((o) => (
          <label
            key={o.key}
            className="flex min-h-[44px] cursor-pointer items-center gap-3 rounded-lg border bg-white px-3 text-base"
            style={{ borderColor: "var(--border)" }}
          >
            <input
              type="checkbox"
              name={o.key}
              defaultChecked={!!client?.[o.key]}
              className="h-5 w-5 shrink-0 accent-[var(--gold-dark)]"
            />
            <span>{o.label}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export function PotentialClientForm({ client }: { client?: PotentialClientData }) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError("");
    const fd = new FormData(e.currentTarget);
    const checked = (k: string) => fd.get(k) === "on";
    const body: Record<string, unknown> = {
      name: fd.get("name"),
      email: fd.get("email") || null,
      phone: fd.get("phone") || null,
      maxBudget: fd.get("maxBudget") || null,
      notes: fd.get("notes") || null,
    };
    for (const o of [...BREED_OPTIONS, ...EYE_OPTIONS, ...SEX_OPTIONS]) body[o.key] = checked(o.key);
    body.openToDiscounted = checked("openToDiscounted");

    const url = client?.id ? `/api/potential-clients/${client.id}` : "/api/potential-clients";
    const res = await fetch(url, {
      method: client?.id ? "PUT" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = await res.json().catch(() => ({}));
    setLoading(false);
    if (!res.ok) {
      setError(data.error || "Save failed");
      return;
    }
    router.push("/potential-clients");
    router.refresh();
  }

  return (
    <form onSubmit={onSubmit} className="card space-y-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label className="label">Name</label>
          <input name="name" className="input" required defaultValue={client?.name || ""} autoComplete="off" />
        </div>
        <div>
          <label className="label">Email</label>
          <input name="email" type="email" className="input" defaultValue={client?.email || ""} inputMode="email" autoComplete="off" />
        </div>
        <div>
          <label className="label">Telephone</label>
          <input name="phone" className="input" defaultValue={client?.phone || ""} inputMode="tel" autoComplete="off" />
        </div>
        <div>
          <label className="label">Maximum budget ($)</label>
          <div className="relative">
            <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--muted)]">$</span>
            <input
              name="maxBudget"
              className="input pl-7"
              inputMode="decimal"
              placeholder="e.g. 2500"
              defaultValue={client?.maxBudget != null ? String(client.maxBudget) : ""}
            />
          </div>
        </div>
        <div className="flex items-end">
          <label
            className="flex min-h-[44px] w-full cursor-pointer items-center gap-3 rounded-lg border bg-white px-3 text-base"
            style={{ borderColor: "var(--border)" }}
          >
            <input
              type="checkbox"
              name="openToDiscounted"
              defaultChecked={!!client?.openToDiscounted}
              className="h-5 w-5 shrink-0 accent-[var(--gold-dark)]"
            />
            <span>Open to a discounted puppy</span>
          </label>
        </div>
      </div>

      <CheckGroup
        legend="Breed interest"
        hint="Tick any that apply. “Open to any” can be ticked on its own or alongside specific breeds."
        options={BREED_OPTIONS}
        client={client}
      />
      <CheckGroup legend="Eye color" options={EYE_OPTIONS} client={client} />
      <CheckGroup legend="Sex preference" options={SEX_OPTIONS} client={client} />

      <div>
        <label className="label">Notes</label>
        <textarea
          name="notes"
          rows={8}
          className="input"
          placeholder="Anything worth remembering when you talk to them, e.g. they recently lost a dog…"
          defaultValue={client?.notes || ""}
        />
      </div>

      {error && <p className="text-sm text-[var(--danger)]">{error}</p>}
      <div className="sticky-actions">
        <button type="submit" className="btn-primary" disabled={loading}>
          {loading ? "Saving…" : "Save potential client"}
        </button>
        <button type="button" className="btn-secondary" onClick={() => router.back()}>
          Cancel
        </button>
      </div>
    </form>
  );
}
