import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PayClient } from "@/components/PayClient";

export const metadata: Metadata = {
  title: "Pay a lease — Mwanga",
  description:
    "Pay 1, 3 or 7 days of a Mwanga PAYGo lease in testnet USDC and receive a real OpenPAYGO token.",
};

export default async function PayPage({
  params,
}: {
  params: Promise<{ leaseId: string }>;
}) {
  const { leaseId: raw } = await params;
  if (!/^\d+$/.test(raw)) notFound();
  const leaseId = Number(raw);
  if (!Number.isSafeInteger(leaseId) || leaseId <= 0) notFound();
  return <PayClient leaseId={leaseId} />;
}
