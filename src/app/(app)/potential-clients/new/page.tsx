import Link from "next/link";
import { PotentialClientForm } from "@/components/PotentialClientForm";

export default function NewPotentialClientPage() {
  return (
    <div className="space-y-4">
      <div>
        <Link href="/potential-clients" className="text-sm text-[var(--gold-dark)] hover:underline">
          ← Potential Clients
        </Link>
        <h1 className="page-title mt-1">New potential client</h1>
        <p className="text-sm text-[var(--muted)]">A lead only: no deposit, no reservation.</p>
      </div>
      <PotentialClientForm />
    </div>
  );
}
