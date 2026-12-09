import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { PotentialClientForm } from "@/components/PotentialClientForm";
import { PotentialClientActions } from "@/components/PotentialClientActions";
import { StatusBadge } from "@/components/StatusBadge";
import { formatDate } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function PotentialClientDetailPage({ params }: { params: { id: string } }) {
  const client = await prisma.potentialClient.findUnique({ where: { id: params.id } });
  if (!client) notFound();
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <Link href="/potential-clients" className="text-sm text-[var(--gold-dark)] hover:underline">
            ← Potential Clients
          </Link>
          <h1 className="page-title mt-1">{client.name}</h1>
          <p className="mt-1 flex flex-wrap items-center gap-2 text-sm text-[var(--muted)]">
            <StatusBadge status={client.status} />
            Added {formatDate(client.createdAt)}
          </p>
        </div>
        <PotentialClientActions id={client.id} name={client.name} status={client.status} />
      </div>
      <PotentialClientForm client={client} />
    </div>
  );
}
