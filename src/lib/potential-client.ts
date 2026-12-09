// Shared definitions for the Potential Clients (lead / interest) section.
// Leads only: no deposits, no link to Customer / Reservation / Payment / Contract.

export const POTENTIAL_CLIENT_STATUSES = ["ACTIVE", "CONVERTED", "ARCHIVED"] as const;

export const BREED_OPTIONS = [
  { key: "wantsGoldendoodle", label: "Goldendoodle", short: "Golden" },
  { key: "wantsBernedoodle", label: "Bernedoodle", short: "Berne" },
  { key: "wantsMunchkinBernedoodle", label: "Munchkin Bernedoodle", short: "Munchkin" },
  { key: "openToAnyBreed", label: "Open to any", short: "Any breed" },
] as const;

export const EYE_OPTIONS = [
  { key: "eyesBlue", label: "Blue" },
  { key: "eyesBrown", label: "Brown" },
  { key: "eyesGreen", label: "Green" },
  { key: "eyesStandard", label: "Standard" },
] as const;

export const SEX_OPTIONS = [
  { key: "sexMale", label: "Male" },
  { key: "sexFemale", label: "Female" },
  { key: "sexEither", label: "Either" },
] as const;

export const BOOL_KEYS = [
  ...BREED_OPTIONS.map((o) => o.key),
  ...EYE_OPTIONS.map((o) => o.key),
  ...SEX_OPTIONS.map((o) => o.key),
  "openToDiscounted",
] as const;

export type PotentialClientBoolKey = (typeof BOOL_KEYS)[number];

export type PotentialClientData = {
  id?: string;
  name: string;
  email?: string | null;
  phone?: string | null;
  maxBudget?: number | null;
  notes?: string | null;
  status?: string;
} & Partial<Record<PotentialClientBoolKey, boolean>>;

function clean(v: unknown): string | null {
  const s = v === null || v === undefined ? "" : String(v).trim();
  return s ? s : null;
}

/** Parse "$1,500" / "1500" / 1500 into a number, or null when blank. Returns undefined when invalid. */
export function parseBudget(v: unknown): number | null | undefined {
  if (v === null || v === undefined || v === "") return null;
  if (typeof v === "number") return Number.isFinite(v) && v >= 0 ? v : undefined;
  const s = String(v).replace(/[$,\s]/g, "");
  if (!s) return null;
  const n = Number(s);
  return Number.isFinite(n) && n >= 0 ? n : undefined;
}

/**
 * Turn a request body into a Prisma data object. For updates only the keys present
 * in the body are touched, so partial updates (e.g. archive) are safe.
 */
export function buildData(body: Record<string, unknown>, partial: boolean) {
  const data: Record<string, unknown> = {};
  const has = (k: string) => !partial || body[k] !== undefined;
  if (has("name")) data.name = String(body.name ?? "").trim();
  if (has("email")) data.email = clean(body.email);
  if (has("phone")) data.phone = clean(body.phone);
  if (has("notes")) data.notes = clean(body.notes);
  if (has("maxBudget")) {
    const b = parseBudget(body.maxBudget);
    if (b === undefined) return { error: "Budget must be a positive number" } as const;
    data.maxBudget = b;
  }
  for (const k of BOOL_KEYS) if (has(k)) data[k] = body[k] === true;
  if (body.status !== undefined) {
    const s = String(body.status).toUpperCase();
    if (!(POTENTIAL_CLIENT_STATUSES as readonly string[]).includes(s))
      return { error: "Invalid status" } as const;
    data.status = s;
  }
  if (data.name !== undefined && !data.name) return { error: "Name required" } as const;
  return { data } as const;
}
