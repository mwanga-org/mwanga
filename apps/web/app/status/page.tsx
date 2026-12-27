import { getHealthSnapshot, toPublicHealth } from "@/lib/health";
import { HealthCards } from "@/components/HealthCards";

export const dynamic = "force-dynamic";

export default async function StatusPage() {
  const health = toPublicHealth(await getHealthSnapshot({ fresh: true }));
  return (
    <div className="stack-lg">
      <div className="page-head">
        <div>
          <h1>Service status</h1>
          <p className="lead">
            Public testnet health for the hosted demo. No balances, addresses or keys are shown.
          </p>
        </div>
      </div>
      <HealthCards health={health} />
      {health.errors.length > 0 ? (
        <div className="banner banner-error">{health.errors[0]}</div>
      ) : (
        <div className="banner banner-ok">All checks pass.</div>
      )}
    </div>
  );
}
