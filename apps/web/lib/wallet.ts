"use client";

let kitPromise: Promise<typeof import("@creit.tech/stellar-wallets-kit/sdk")["StellarWalletsKit"]> | null = null;

async function getKit() {
  if (!kitPromise) {
    kitPromise = (async () => {
      const [sdk, modules, types] = await Promise.all([
        import("@creit.tech/stellar-wallets-kit/sdk"),
        import("@creit.tech/stellar-wallets-kit/modules/utils"),
        import("@creit.tech/stellar-wallets-kit/types"),
      ]);
      sdk.StellarWalletsKit.init({
        modules: modules.defaultModules(),
        network: types.Networks.TESTNET,
      });
      return sdk.StellarWalletsKit;
    })();
  }
  return kitPromise;
}

export async function connectWallet(): Promise<string> {
  const kit = await getKit();
  const { address } = await kit.authModal();
  if (!address) throw new Error("No wallet address returned.");
  return address;
}

export async function signWithWallet(
  xdr: string,
  address: string,
  networkPassphrase: string,
): Promise<string> {
  const kit = await getKit();
  const { signedTxXdr } = await kit.signTransaction(xdr, { address, networkPassphrase });
  if (!signedTxXdr) throw new Error("The wallet did not return a signed transaction.");
  return signedTxXdr;
}

export async function disconnectWallet(): Promise<void> {
  try {
    const kit = await getKit();
    await kit.disconnect();
  } catch {
    // Nothing to disconnect.
  }
}

export async function submitSignedXdr(
  signedXdr: string,
  rpcUrl: string,
  networkPassphrase: string,
): Promise<string> {
  const { rpc, TransactionBuilder } = await import("@stellar/stellar-sdk");
  const server = new rpc.Server(rpcUrl);
  const transaction = TransactionBuilder.fromXDR(signedXdr, networkPassphrase);
  let sent: Awaited<ReturnType<typeof server.sendTransaction>> | null = null;
  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      const candidate = await server.sendTransaction(transaction);
      if (candidate.status === "ERROR") {
        throw new Error("Testnet rejected the payment. No money moved.");
      }
      if (candidate.status === "TRY_AGAIN_LATER") {
        if (attempt < 2) {
          await new Promise((resolve) => setTimeout(resolve, 1000 * (attempt + 1)));
          continue;
        }
        throw new Error("Testnet is busy. Try again.");
      }
      sent = candidate;
      break;
    } catch (error) {
      if (error instanceof Error && /testnet rejected|testnet is busy/i.test(error.message)) {
        throw error;
      }
      if (attempt === 2) {
        throw new Error("Could not send the payment to testnet. Try again.");
      }
      await new Promise((resolve) => setTimeout(resolve, 1000 * (attempt + 1)));
    }
  }
  if (!sent) {
    throw new Error("Testnet did not accept the payment. Try again.");
  }
  const hash = sent.hash;
  const deadline = Date.now() + 90_000;
  while (Date.now() < deadline) {
    try {
      const result = await server.getTransaction(hash);
      if (result.status === rpc.Api.GetTransactionStatus.SUCCESS) return hash;
      if (result.status === rpc.Api.GetTransactionStatus.FAILED) {
        throw new Error("The payment failed on testnet. No money moved.");
      }
    } catch (error) {
      if (error instanceof Error && /payment failed/i.test(error.message)) throw error;
    }
    await new Promise((resolve) => setTimeout(resolve, 1000));
  }
  throw new Error(
    `Payment was sent (${hash.slice(0, 8)}…) but not confirmed yet. Check Stellar Expert before retrying.`,
  );
}
