import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SimulatorPanel } from "@/components/SimulatorPanel";

export const metadata: Metadata = {
  title: "Device simulator — Mwanga",
  description:
    "Enter a 9-digit OpenPAYGO token in the Mwanga device simulator. Simulated hardware using the official OpenPAYGO decoder.",
};

export default async function SimulatorPage({
  params,
}: {
  params: Promise<{ leaseId: string }>;
}) {
  const { leaseId: raw } = await params;
  if (!/^\d+$/.test(raw)) notFound();
  const leaseId = Number(raw);
  if (!Number.isSafeInteger(leaseId) || leaseId <= 0) notFound();
  return <SimulatorPanel leaseId={leaseId} />;
}
