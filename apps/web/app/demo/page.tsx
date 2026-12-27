import type { Metadata } from "next";
import { getDeployment } from "@mwanga/sdk/addresses";
import { DemoPipeline } from "@/components/DemoPipeline";

export const metadata: Metadata = {
  title: "Demo — Mwanga",
  description:
    "Run the full Mwanga 14-day lease demo on Stellar testnet with no wallet: six transactions, three OpenPAYGO tokens and a live simulator.",
};

export default function DemoPage() {
  const deployment = getDeployment();
  return <DemoPipeline demoCustomer={deployment.demoCustomer} />;
}
