import type { Metadata } from "next";
import { getDeployment } from "@mwanga/sdk/addresses";
import { OperatorConsole } from "@/components/OperatorConsole";

export const metadata: Metadata = {
  title: "Operator console — Mwanga",
  description:
    "Create PAYGo leases and issue OpenPAYGO tokens from the Mwanga operator console on Stellar testnet.",
};

export default function OperatorPage() {
  const deployment = getDeployment();
  return (
    <OperatorConsole
      demoCustomer={deployment.demoCustomer}
      assetLabel={deployment.asset.label}
      supportsCounterSync={deployment.supportsCounterSync}
    />
  );
}
