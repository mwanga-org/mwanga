const EXPLORER_BASE = "https://stellar.expert/explorer/testnet";

export function explorerTx(hash: string): string {
  return `${EXPLORER_BASE}/tx/${hash}`;
}

export function explorerContract(contractId: string): string {
  return `${EXPLORER_BASE}/contract/${contractId}`;
}
