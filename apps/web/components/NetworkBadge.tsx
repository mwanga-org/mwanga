export function NetworkBadge({ label }: { label: string }) {
  return (
    <div className="testnet-banner" role="note">
      <span className="testnet-dot" aria-hidden="true" />
      <span>
        <strong>Testnet — test funds only.</strong> {label} has no value.
      </span>
    </div>
  );
}
