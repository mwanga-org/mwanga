import {
  Asset,
  BASE_FEE,
  Horizon,
  Keypair,
  Memo,
  Operation,
  TransactionBuilder,
} from "@stellar/stellar-sdk";
import { getDeployment, explorerTx } from "@mwanga/sdk";
import {
  RAW7,
  appendEvidence,
  assertTestnet,
  formatAmount7,
  friendbot,
  getAccountBalances,
  loadRootEnv,
  mainWrapper,
  requireKeypair,
  retry,
} from "./common";

const TARGET_USDC = 50n * RAW7;
const OPERATOR_MIN_XLM = 5n * RAW7;
const DEMO_MIN_XLM = 2n * RAW7;

async function ensureAccount(
  horizon: Horizon.Server,
  address: string,
  label: string,
  assetCode: string,
  assetIssuer: string,
) {
  let balances = await getAccountBalances(horizon, address, assetCode, assetIssuer);
  if (!balances) {
    console.log(`${label} account is missing; calling Friendbot (testnet only).`);
    await friendbot(address);
    balances = await retry(() =>
      getAccountBalances(horizon, address, assetCode, assetIssuer),
    );
    if (!balances) throw new Error(`${label} account was not created by Friendbot`);
  }
  return balances;
}

async function ensureTrustline(
  horizon: Horizon.Server,
  keypair: Keypair,
  assetCode: string,
  assetIssuer: string,
  label: string,
): Promise<string | null> {
  const balances = await getAccountBalances(
    horizon,
    keypair.publicKey(),
    assetCode,
    assetIssuer,
  );
  if (!balances) throw new Error(`${label} account is missing`);
  if (balances.assetTrustline) return null;
  const deployment = getDeployment();
  const account = await retry(() => horizon.loadAccount(keypair.publicKey()));
  const asset = new Asset(assetCode, assetIssuer);
  const tx = new TransactionBuilder(account, {
    fee: BASE_FEE,
    networkPassphrase: deployment.networkPassphrase,
  })
    .addOperation(Operation.changeTrust({ asset }))
    .setTimeout(60)
    .build();
  tx.sign(keypair);
  const result = await horizon.submitTransaction(tx);
  return result.hash;
}

async function classicPayment(
  horizon: Horizon.Server,
  source: Keypair,
  destination: string,
  assetCode: string,
  assetIssuer: string,
  rawAmount: bigint,
  memo: string,
): Promise<string> {
  const deployment = getDeployment();
  const account = await retry(() => horizon.loadAccount(source.publicKey()));
  const asset = new Asset(assetCode, assetIssuer);
  const tx = new TransactionBuilder(account, {
    fee: BASE_FEE,
    networkPassphrase: deployment.networkPassphrase,
  })
    .addOperation(
      Operation.payment({
        destination,
        asset,
        amount: formatAmount7(rawAmount, { minFraction: 7, maxFraction: 7 }),
      }),
    )
    .addMemo(Memo.text(memo))
    .setTimeout(60)
    .build();
  tx.sign(source);
  const result = await horizon.submitTransaction(tx);
  return result.hash;
}

async function quoteXlmForAsset(
  horizonUrl: string,
  customer: string,
  assetCode: string,
  assetIssuer: string,
  destinationAmount: string,
): Promise<string | null> {
  const params = new URLSearchParams({
    source_account: customer,
    destination_asset_type: "credit_alphanum4",
    destination_asset_code: assetCode,
    destination_asset_issuer: assetIssuer,
    destination_amount: destinationAmount,
  });
  try {
    const response = await fetch(`${horizonUrl.replace(/\/$/, "")}/paths?${params.toString()}`, {
      signal: AbortSignal.timeout(20_000),
    });
    if (!response.ok) return null;
    const body = (await response.json()) as {
      _embedded?: { records?: Array<{ source_asset_type?: string; source_amount?: string; path?: unknown[] }> };
    };
    const records = body._embedded?.records ?? [];
    const direct = records.find(
      (record) =>
        record.source_asset_type === "native" &&
        Array.isArray(record.path) &&
        record.path.length === 0,
    );
    return direct?.source_amount ? String(direct.source_amount) : null;
  } catch {
    return null;
  }
}

async function mintTestDollar(
  horizon: Horizon.Server,
  customerPublic: string,
  issuerPublic: string,
  assetCode: string,
  rawAmount: bigint,
): Promise<string> {
  const issuerSecret = process.env.TMUSDC_ISSUER_SECRET || process.env.DEPLOY_SECRET;
  if (!issuerSecret) {
    throw new Error(
      "test-dollar mode needs TMUSDC_ISSUER_SECRET or DEPLOY_SECRET matching asset.issuer",
    );
  }
  const issuer = Keypair.fromSecret(issuerSecret);
  if (issuer.publicKey() !== issuerPublic) {
    throw new Error("test-dollar issuer secret does not match asset.issuer");
  }
  return classicPayment(
    horizon,
    issuer,
    customerPublic,
    assetCode,
    issuerPublic,
    rawAmount,
    "Mwanga TMUSDC mint",
  );
}

async function main(): Promise<void> {
  loadRootEnv();
  const deployment = getDeployment();
  assertTestnet(deployment);
  const horizon = new Horizon.Server(deployment.horizonUrl);
  const operator = requireKeypair("OPERATOR_SECRET", deployment.operator);
  const demoAddress = deployment.demoCustomer;
  const assetCode = deployment.asset.code;
  const assetIssuer = deployment.asset.issuer;

  const evidence: string[] = [];
  let operatorBalances = await ensureAccount(
    horizon,
    operator.publicKey(),
    "operator",
    assetCode,
    assetIssuer,
  );
  let demoCurrent = await ensureAccount(
    horizon,
    demoAddress,
    "demo customer",
    assetCode,
    assetIssuer,
  );
  if (demoCurrent.xlm < DEMO_MIN_XLM) {
    evidence.push(
      `- Demo customer XLM after Friendbot: ${formatAmount7(demoCurrent.xlm)} (below ${formatAmount7(DEMO_MIN_XLM)} minimum).`,
    );
  }
  if (operatorBalances.xlm < OPERATOR_MIN_XLM) {
    evidence.push(
      `- Operator XLM after Friendbot: ${formatAmount7(operatorBalances.xlm)} (below ${formatAmount7(OPERATOR_MIN_XLM)} minimum).`,
    );
  }
  if (operatorBalances.xlm < OPERATOR_MIN_XLM || demoCurrent.xlm < DEMO_MIN_XLM) {
    throw new Error(
      "XLM balance is low; Friendbot only funds missing accounts. Top up XLM on testnet manually.",
    );
  }

  operatorBalances = (await getAccountBalances(horizon, operator.publicKey(), assetCode, assetIssuer))!;
  demoCurrent = (await getAccountBalances(horizon, demoAddress, assetCode, assetIssuer))!;
  console.log(
    `Balances: operator ${formatAmount7(operatorBalances.asset)} ${assetCode}, demo customer ${formatAmount7(demoCurrent.asset)} ${assetCode}`,
  );

  if (demoCurrent.asset >= TARGET_USDC) {
    console.log(
      `Demo customer already has at least ${formatAmount7(TARGET_USDC)} ${assetCode}; no top-up needed.`,
    );
    evidence.push(
      `- No top-up needed: demo customer has ${formatAmount7(demoCurrent.asset)} ${assetCode} (target ${formatAmount7(TARGET_USDC)}); operator has ${formatAmount7(operatorBalances.asset)} ${assetCode}.`,
    );
    appendEvidence("Step 5: fund check", evidence);
    return;
  }

  const operatorTrust = await ensureTrustline(
    horizon,
    operator,
    assetCode,
    assetIssuer,
    "operator",
  );
  if (operatorTrust) {
    console.log(`Operator ${assetCode} trustline tx: ${operatorTrust}`);
    evidence.push(`- Operator ${assetCode} trustline tx: \`${operatorTrust}\` (${explorerTx(operatorTrust)}).`);
  }
  if (!demoCurrent.assetTrustline) {
    const demoKeypair = requireKeypair("DEMO_CUSTOMER_SECRET", deployment.demoCustomer);
    const demoTrust = await ensureTrustline(
      horizon,
      demoKeypair,
      assetCode,
      assetIssuer,
      "demo customer",
    );
    if (demoTrust) {
      console.log(`Demo customer ${assetCode} trustline tx: ${demoTrust}`);
      evidence.push(`- Demo customer ${assetCode} trustline tx: \`${demoTrust}\` (${explorerTx(demoTrust)}).`);
    }
  }

  operatorBalances = (await getAccountBalances(horizon, operator.publicKey(), assetCode, assetIssuer))!;
  demoCurrent = (await getAccountBalances(horizon, demoAddress, assetCode, assetIssuer))!;
  const deficit = TARGET_USDC - demoCurrent.asset;
  const beforeOperatorUsdc = operatorBalances.asset;
  const beforeDemoUsdc = demoCurrent.asset;

  let paymentHash: string | null = null;
  if (operatorBalances.asset >= deficit) {
    paymentHash = await classicPayment(
      horizon,
      operator,
      demoAddress,
      assetCode,
      assetIssuer,
      deficit,
      "Mwanga demo float",
    );
  } else if (deployment.asset.isTestDollar) {
    paymentHash = await mintTestDollar(
      horizon,
      demoAddress,
      assetIssuer,
      assetCode,
      deficit,
    );
  }

  if (!paymentHash) {
    const amount = formatAmount7(deficit, { minFraction: 2, maxFraction: 7 });
    const sendMax = "50";
    const quote = await quoteXlmForAsset(
      deployment.horizonUrl,
      demoAddress,
      assetCode,
      assetIssuer,
      amount,
    );
    const quoteParams = new URLSearchParams({
      source_account: demoAddress,
      destination_asset_type: "credit_alphanum4",
      destination_asset_code: assetCode,
      destination_asset_issuer: assetIssuer,
      destination_amount: amount,
    });
    const quoteUrl = `${deployment.horizonUrl.replace(/\/$/, "")}/paths?${quoteParams.toString()}`;
    console.log("");
    console.log(
      `Operator ${assetCode} is short: operator has ${formatAmount7(beforeOperatorUsdc)}, demo customer needs ${amount} to reach ${formatAmount7(TARGET_USDC)}.`,
    );
    console.log("No USDC transfer was sent.");
    console.log("");
    console.log("Use the S3 faucet/swap recipe (testnet only):");
    console.log(`1. Both accounts must exist with XLM. Friendbot (only if missing):`);
    console.log(`   curl -sS 'https://friendbot.stellar.org/?addr=${operator.publicKey()}'`);
    console.log(`   curl -sS 'https://friendbot.stellar.org/?addr=${demoAddress}'`);
    console.log(`2. Add a ${assetCode} trustline to ${assetCode}:${assetIssuer} on both accounts with Operation.changeTrust.`);
    console.log(`3. Ask Horizon for the quote for ${amount} ${assetCode}:`);
    console.log(`   ${quoteUrl}`);
    console.log(
      quote
        ? `   Quote: ${quote} XLM for ${amount} ${assetCode}.`
        : "   No direct XLM path quote was returned; check the URL and retry after a testnet reset.",
    );
    console.log(
      `4. Customer (${demoAddress}) Operation.pathPaymentStrictReceive: send native XLM, sendMax ${sendMax} XLM, destination helper ${operator.publicKey()}, destAsset ${assetCode}:${assetIssuer}, destAmount ${amount}, path [].`,
    );
    console.log(
      `5. Helper (operator) Operation.payment: send ${amount} ${assetCode} to the customer ${demoAddress}.`,
    );
    console.log(`6. Verify the customer ${assetCode} balance is ${formatAmount7(TARGET_USDC)}.`);
    console.log(
      `Note: spike S3 used destination_amount=50 when the customer started at 0; this shortfall is ${amount}.`,
    );
    console.log("Testnet only. Testnet USDC has no value.");
    evidence.push(
      `- Operator ${assetCode} short: operator ${formatAmount7(beforeOperatorUsdc)}, demo customer ${formatAmount7(beforeDemoUsdc)} (deficit ${amount}); no payment sent; S3 recipe printed.`,
    );
    appendEvidence("Step 5: fund needs operator USDC (recipe fallback)", evidence);
    process.exitCode = 1;
    return;
  }

  const afterOperator = (await getAccountBalances(
    horizon,
    operator.publicKey(),
    assetCode,
    assetIssuer,
  ))!;
  const afterDemo = (await getAccountBalances(horizon, demoAddress, assetCode, assetIssuer))!;
  if (afterDemo.asset < TARGET_USDC) {
    throw new Error(
      `top-up did not reach target: demo customer has ${formatAmount7(afterDemo.asset)} ${assetCode}`,
    );
  }
  if (afterOperator.xlm < OPERATOR_MIN_XLM || afterDemo.xlm < DEMO_MIN_XLM) {
    throw new Error("XLM balance dropped below the doctor minimum after funding");
  }

  console.log(
    `Top-up tx: ${paymentHash} (${explorerTx(paymentHash)})`,
  );
  console.log(
    `Demo customer ${assetCode}: ${formatAmount7(beforeDemoUsdc)} → ${formatAmount7(afterDemo.asset)}; operator ${assetCode}: ${formatAmount7(beforeOperatorUsdc)} → ${formatAmount7(afterOperator.asset)}.`,
  );
  console.log(
    `XLM: operator ${formatAmount7(afterOperator.xlm)}, demo customer ${formatAmount7(afterDemo.xlm)}.`,
  );
  console.log("Testnet only. Testnet USDC has no value.");

  evidence.push(
    `- Top-up from operator to demo customer: \`${paymentHash}\` (${explorerTx(paymentHash)}).`,
    `- Demo customer ${assetCode}: ${formatAmount7(beforeDemoUsdc)} → ${formatAmount7(afterDemo.asset)}; operator ${assetCode}: ${formatAmount7(beforeOperatorUsdc)} → ${formatAmount7(afterOperator.asset)}; target ${formatAmount7(TARGET_USDC)}.`,
    `- XLM: operator ${formatAmount7(afterOperator.xlm)}, demo customer ${formatAmount7(afterDemo.xlm)}.`,
    "- Testnet only; testnet USDC has no value.",
  );
  appendEvidence("Step 5: fund demo customer USDC from operator", evidence);
}

void mainWrapper(main);
