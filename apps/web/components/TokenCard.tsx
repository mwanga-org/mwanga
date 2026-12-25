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
    <div className={`token-card ${isOwnership ? "is-owned" : ""}`}>
      <div className="token-head">
        <div>
          <div className="token-name">{heading}</div>
          <div className="token-kind">
            {isOwnership
              ? "Ownership, disables PAYGo"
              : `Days token, ${token.value} day${token.value === 1 ? "" : "s"}`}
          </div>
        </div>
        <div className="token-tags mono">
          {typeof token.seq === "number" ? `seq ${token.seq}, ` : ""}count {token.count}, value{" "}
          {token.value}
        </div>
      </div>
      <div className="token-plate mono" aria-label={`9-digit token ${token.token}`}>
        {token.token}
      </div>
      <div className="token-foot">
        <span>{tokenKindLabel(token.kind)}</span>
        {token.txHash ? (
          <a
            className="link"
            href={stellarExpertTx(token.txHash)}
            target="_blank"
            rel="noreferrer"
          >
            View issue transaction ↗
          </a>
        ) : null}
      </div>
    </div>
  );
}
