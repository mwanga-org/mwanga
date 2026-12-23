import { describe, expect, it } from "vitest";
import { explorerContract, explorerTx } from "../links";

describe("Stellar Expert links", () => {
  it("builds testnet transaction and contract links", () => {
    expect(explorerTx("abc123")).toBe(
      "https://stellar.expert/explorer/testnet/tx/abc123",
    );
    expect(explorerContract("CCFUXFBZIDNBJSB6Q7WYTFA5SEQP3HYSHI2KB72ARP5DT2VE5A55LZCK")).toBe(
      "https://stellar.expert/explorer/testnet/contract/CCFUXFBZIDNBJSB6Q7WYTFA5SEQP3HYSHI2KB72ARP5DT2VE5A55LZCK",
    );
  });
});
