import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { PotentialClientBadges } from "@/components/PotentialClientBadges";
import { StatusBadge } from "@/components/StatusBadge";
import {
  BREED_OPTIONS,
  EYE_OPTIONS,
  SEX_OPTIONS,
  POTENTIAL_CLIENT_STATUSES,
} from "@/lib/potential-client";

export const dynamic = "force-dynamic";

type SP = { q?: string; status?: string; breed?: string | string[]; eyes?: string | string[]; sex?: string | string[] };

const arr = (v?: string | string[]) => (v === undefined ? [] : Array.isArray(v) ? v : [v]);

function money(n: number | null) {
  return n == null ? "—" : `$${n.toLocaleString("en-US", { maximumFractionDigits: 2 })}`;
}

export default async function PotentialClientsPage({ searchParams }: { searchParams: SP }) {
  const q = searchParams.q?.trim();
  const status = (searchParams.status || "ACTIVE").toUpperCase();
  const breeds = arr(searchParams.breed).filter((k) => BREED_OPTIONS.some((o) => o.key === k && o.key !== "openToAnyBreed"));
  const eyes = arr(searchParams.eyes).filter((k) => EYE_OPTIONS.some((o) => o.key === k));
  const sexes = arr(searchParams.sex).filter((k) => SEX_OPTIONS.some((o) => o.key === k && o.key !== "sexEither"));

  // Checked filters match anyone who wants that option, plus people who said
  // "open to any breed" / "either sex" (they'd take it too).
  const and: Record<string, unknown>[] = [];
  if (status !== "ALL" && (POTENTIAL_CLIENT_STATUSES as readonly string[]).includes(status)) and.push({ status });
  if (q) and.push({ OR: [{ name: { contains: q } }, { email: { contains: q } }, { phone: { contains: q } }] });
  if (breeds.length) and.push({ OR: [...breeds.map((k) => ({ [k]: true })), { openToAnyBreed: true }] });
  if (eyes.length) and.push({ OR: eyes.map((k) => ({ [k]: true })) });
  if (sexes.length) and.push({ OR: [...sexes.map((k) => ({ [k]: true })), { sexEither: true }] });

  const clients = await prisma.potentialClient.findMany({
    where: and.length ? { AND: and as never } : undefined,
    orderBy: { createdAt: "desc" },
  });

  const chip = "flex min-h-[44px] cursor-pointer items-center gap-2 rounded-lg border bg-white px-3 text-sm";

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="page-title">Potential Clients</h1>
          <p className="text-sm text-[var(--muted)]">{clients.length} shown · leads only, no deposits</p>
        </div>
        <Link href="/potential-clients/new" className="btn-primary">
          New potential client
        </Link>
      </div>

      <form className="card space-y-4">
        <div className="flex flex-wrap gap-3">
          <input
            name="q"
            className="input max-w-xs"
            placeholder="Search name, email, phone"
            defaultValue={q || ""}
          />
          <select name="status" className="input w-auto" defaultValue={status}>
            <option value="ACTIVE">Active</option>
            <option value="CONVERTED">Converted</option>
            <option value="ARCHIVED">Archived</option>
            <option value="ALL">All</option>
          </select>
        </div>
        <details className="space-y-4" open={breeds.length + eyes.length + sexes.length > 0}>
        <summary className="label cursor-pointer select-none py-2">
          ▸ Filters: breed, eye color, sex{breeds.length + eyes.length + sexes.length > 0 ? ` (${breeds.length + eyes.length + sexes.length} on)` : ""}
        </summary>
        <fieldset className="mb-4">
          <legend className="label">Breed (includes “open to any”)</legend>
          <div className="flex flex-wrap gap-2">
            {BREED_OPTIONS.filter((o) => o.key !== "openToAnyBreed").map((o) => (
              <label key={o.key} className={chip} style={{ borderColor: "var(--border)" }}>
                <input type="checkbox" name="breed" value={o.key} defaultChecked={breeds.includes(o.key)} className="h-5 w-5 accent-[var(--gold-dark)]" />
                {o.label}
              </label>
            ))}
          </div>
        </fieldset>
        <fieldset className="mb-4">
          <legend className="label">Eye color</legend>
          <div className="flex flex-wrap gap-2">
            {EYE_OPTIONS.map((o) => (
              <label key={o.key} className={chip} style={{ borderColor: "var(--border)" }}>
                <input type="checkbox" name="eyes" value={o.key} defaultChecked={eyes.includes(o.key)} className="h-5 w-5 accent-[var(--gold-dark)]" />
                {o.label}
              </label>
            ))}
          </div>
        </fieldset>
        <fieldset>
          <legend className="label">Sex (includes “either”)</legend>
          <div className="flex flex-wrap gap-2">
            {SEX_OPTIONS.filter((o) => o.key !== "sexEither").map((o) => (
              <label key={o.key} className={chip} style={{ borderColor: "var(--border)" }}>
                <input type="checkbox" name="sex" value={o.key} defaultChecked={sexes.includes(o.key)} className="h-5 w-5 accent-[var(--gold-dark)]" />
                {o.label}
              </label>
            ))}
          </div>
        </fieldset>
        </details>
        <div className="flex gap-2">
          <button type="submit" className="btn-secondary">
            Apply
          </button>
          <Link href="/potential-clients" className="btn-ghost">
            Clear
          </Link>
        </div>
      </form>

      <div className="grid gap-3 sm:hidden">
        {clients.map((c) => (
          <Link key={c.id} href={`/potential-clients/${c.id}`} className="card block space-y-2">
            <div className="flex items-start justify-between gap-2">
              <div className="font-medium text-[var(--brown)]">{c.name}</div>
              {c.status !== "ACTIVE" && <StatusBadge status={c.status} />}
            </div>
            <div className="text-sm">{c.phone || "—"}</div>
            <div className="text-sm text-[var(--muted)]">Budget: {money(c.maxBudget)}</div>
            <PotentialClientBadges client={c} />
          </Link>
        ))}
        {clients.length === 0 && <p className="text-[var(--muted)]">No potential clients</p>}
      </div>

      <div className="table-wrap hidden bg-white sm:block">
        <table className="data">
          <thead>
            <tr>
              <th>Name</th>
              <th>Phone</th>
              <th>Budget</th>
              <th>Interests</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {clients.map((c) => (
              <tr key={c.id}>
                <td>
                  <Link href={`/potential-clients/${c.id}`} className="font-medium hover:underline">
                    {c.name}
                  </Link>
                  {c.email && <div className="text-xs text-[var(--muted)]">{c.email}</div>}
                </td>
                <td className="text-sm">{c.phone || "—"}</td>
                <td className="text-sm">{money(c.maxBudget)}</td>
                <td>
                  <PotentialClientBadges client={c} />
                </td>
                <td>
                  <StatusBadge status={c.status} />
                </td>
              </tr>
            ))}
            {clients.length === 0 && (
              <tr>
                <td colSpan={5} className="text-center text-[var(--muted)]">
                  No potential clients
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
