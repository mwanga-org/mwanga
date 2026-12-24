import { stellarExpertTx, tokenKindLabel } from "@/lib/format";

export interface TokenCardData {
  seq?: number;
  kind: string;
  value: number;
  count: number;
  token: string;
  txHash?: string;
}

export function TokenCard({
  token,
  heading = "OpenPAYGO token",
}: {
  token: TokenCardData;
  heading?: string;
}) {
  const isOwnership = token.kind === "ownership" || token.value === 998;
  return (
    <div className={`token-card ${isOwnership ? "token-card-owned" : ""}`}>
      <div className="token-card-head">
        <div>
          <div className="eyebrow">{heading}</div>
          <div className="token-meta">
            {isOwnership ? "Ownership · disable PAYGo" : `Days token · ${token.value} day${token.value === 1 ? "" : "s"}`}
          </div>
        </div>
        <div className="token-counts">
          {typeof token.seq === "number" ? <span>seq {token.seq}</span> : null}
          <span>count {token.count}</span>
          <span>value {token.value}</span>
        </div>
      </div>
      <div className="token-digits mono" aria-label={`9-digit token ${token.token}`}>
        {token.token}
      </div>
      <div className="token-foot">
        <span>{tokenKindLabel(token.kind)}</span>
        {token.txHash ? (
          <a
            className="text-link"
            href={stellarExpertTx(token.txHash)}
            target="_blank"
            rel="noreferrer"
          >
            View issue tx ↗
          </a>
        ) : null}
      </div>
    </div>
  );
}
