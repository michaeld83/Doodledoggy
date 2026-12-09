import {
  BREED_OPTIONS,
  EYE_OPTIONS,
  SEX_OPTIONS,
  type PotentialClientData,
} from "@/lib/potential-client";

export function PotentialClientBadges({ client }: { client: PotentialClientData }) {
  const on = (k: string) => !!(client as Record<string, unknown>)[k];
  const breeds = BREED_OPTIONS.filter((o) => on(o.key));
  const eyes = EYE_OPTIONS.filter((o) => on(o.key));
  const sexes = SEX_OPTIONS.filter((o) => on(o.key));
  if (!breeds.length && !eyes.length && !sexes.length && !client.openToDiscounted) {
    return <span className="text-sm text-[var(--muted)]">No preferences set</span>;
  }
  return (
    <div className="flex flex-wrap gap-1.5">
      {breeds.map((o) => (
        <span key={o.key} className="badge-info">{o.label}</span>
      ))}
      {eyes.map((o) => (
        <span key={o.key} className="badge-neutral">{o.label} eyes</span>
      ))}
      {sexes.map((o) => (
        <span key={o.key} className="badge-success">{o.label}</span>
      ))}
      {client.openToDiscounted && <span className="badge-warn">Discount OK</span>}
    </div>
  );
}
