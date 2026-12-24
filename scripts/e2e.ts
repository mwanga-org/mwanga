import { Horizon, rpc } from "@stellar/stellar-sdk";
import type { Transaction } from "@stellar/stellar-sdk";
import {
  canIssueDays,
  createLeaseClient,
  createSimulator,
  deviceHash,
  enterToken,
  expectedNextCounts,
  explorerTx,
  generateDaysToken,
  generateOwnershipToken,
  getDeployment,
  isNineDigitToken,
  isValidNextCount,
  simulatorView,
  startingCodeFor,
} from "@mwanga/sdk";
import type { DeviceTokenConfig } from "@mwanga/sdk";
import {
  RAW7,
  appendEvidence,
  assertTestnet,
  expectContractError,
  formatAmount7,
  getAccountBalances,
  getSacBalance,
  loadEnvNumber,
  loadRootEnv,
  mainWrapper,
  randomHex,
  readLeaseRetry,
  requireKeypair,
  retry,
  shortAddress,
  submitSignedTransaction,
} from "./common";

const PRICE_PER_DAY = 5_000_000n; // 0.50 USDC with 7 decimals
const TOTAL_DAYS = 14;
const PAYMENT_DAYS = 7;
const PAYMENT_AMOUNT = PRICE_PER_DAY * BigInt(PAYMENT_DAYS); // 3.50 USDC

async function main(): Promise<void> {
  loadRootEnv();
  const deployment = getDeployment();
  assertTestnet(deployment);
  const timeoutMs = loadEnvNumber("E2E_TIMEOUT_MS", 180_000);
  const horizon = new Horizon.Server(deployment.horizonUrl);
  const server = new rpc.Server(deployment.rpcUrl);
  const client = createLeaseClient();
  const operator = requireKeypair("OPERATOR_SECRET", deployment.operator);
  const customer = requireKeypair("DEMO_CUSTOMER_SECRET", deployment.demoCustomer);

  const initialOperator = await retry(() =>
    getAccountBalances(horizon, deployment.operator, deployment.asset.code, deployment.asset.issuer),
  );
  const initialCustomer = await retry(() =>
    getAccountBalances(horizon, deployment.demoCustomer, deployment.asset.code, deployment.asset.issuer),
  );
  if (!initialOperator) throw new Error("operator account not found on testnet");
  if (!initialCustomer) throw new Error("demo customer account not found on testnet");
  if (initialCustomer.asset < PAYMENT_AMOUNT * 2n) {
    throw new Error(
      `demo customer needs 7.00 USDC for e2e; has ${formatAmount7(initialCustomer.asset)} USDC. Run npm run fund.`,
    );
  }
  if (initialOperator.xlm < 5n * RAW7) {
    throw new Error("operator needs at least 5 XLM for e2e");
  }

  const config = await retry(() => client.getConfig());
  if (config.paused) throw new Error("contract is paused");
  if (config.usdc !== deployment.asset.sac) {
    throw new Error("contract usdc does not match deployments/testnet.json asset.sac");
  }
  const initialContractBalance = await getSacBalance(
    deployment.operator,
    deployment.asset.sac,
    deployment.contract,
  );
  if (initialContractBalance !== 0n) {
    throw new Error(`contract USDC balance is ${initialContractBalance}, expected 0`);
  }
  const initialLeaseCount = await retry(() => client.leaseCount());

  const serial = `MWANGA-E2E-${Date.now()}-${randomHex(3).toUpperCase()}`;
  const keyHex = randomHex(16);
  const device: DeviceTokenConfig = {
    keyHex,
    startingCode: startingCodeFor(keyHex),
    startCount: 0,
  };
  const deviceHashBytes = deviceHash(serial);
  const deviceHashHex = Buffer.from(deviceHashBytes).toString("hex");
  const meter = createSimulator(device);

  const txRows: Array<{ step: string; hash: string; link: string; result: string }> = [];
  const simulatorLines: string[] = [];
  const negativeLines: string[] = [];

  async function submitStep(
    step: string,
    txPromise: Promise<Transaction>,
    signer: typeof operator,
    result: string,
  ): Promise<{ hash: string; returnValue: unknown; link: string }> {
    const tx = await txPromise;
    const submitted = await submitSignedTransaction(tx, signer, { timeoutMs, server });
    const link = explorerTx(submitted.hash);
    txRows.push({ step, hash: submitted.hash, link, result });
    console.log(`  ✓ ${step}: ${submitted.hash}`);
    return { hash: submitted.hash, returnValue: submitted.returnValue, link };
  }

  async function balances() {
    const [operatorBalances, customerBalances] = await Promise.all([
      retry(() =>
        getAccountBalances(horizon, deployment.operator, deployment.asset.code, deployment.asset.issuer),
      ),
      retry(() =>
        getAccountBalances(horizon, deployment.demoCustomer, deployment.asset.code, deployment.asset.issuer),
      ),
    ]);
    if (!operatorBalances || !customerBalances) {
      throw new Error("balance read failed: account not found");
    }
    return { operator: operatorBalances.asset, customer: customerBalances.asset };
  }

  async function assertContractZeroBalance(label: string): Promise<void> {
    const balance = await getSacBalance(
      deployment.operator,
      deployment.asset.sac,
      deployment.contract,
    );
    if (balance !== 0n) {
      throw new Error(`${label}: contract USDC balance is ${balance}, expected 0`);
    }
  }

  console.log("Mwanga e2e — Stellar testnet only. Testnet USDC has no value.");
  console.log(`Fresh device serial ${serial}; device_hash ${deviceHashHex}`);
  console.log(`Operator ${shortAddress(operator.publicKey())}; demo customer ${shortAddress(customer.publicKey())}`);

  // 1. Create the main 14-day lease.
  console.log("1. create_lease (14 days at 0.50 USDC/day)");
  const create = await submitStep(
    "create_lease",
    client.createLease(operator.publicKey(), {
      customer: customer.publicKey(),
      deviceHash: deviceHashBytes,
      pricePerDay7: PRICE_PER_DAY,
      totalDays: TOTAL_DAYS,
      startCount: 0,
    }),
    operator,
    "lease created; 14 days at 5,000,000 raw/day; start_count 0",
  );
  const leaseId = Number(create.returnValue);
  if (!Number.isSafeInteger(leaseId) || leaseId <= 0) {
    throw new Error("create_lease did not return a lease id");
  }
  let lease = await readLeaseRetry(client, leaseId);
  if (
    lease.status !== "active" ||
    lease.paidDays !== 0 ||
    lease.tokenDays !== 0 ||
    lease.totalDays !== TOTAL_DAYS ||
    lease.pricePerDay7 !== PRICE_PER_DAY ||
    lease.startCount !== 0 ||
    lease.lastTokenCount !== 0 ||
    lease.customer !== deployment.demoCustomer ||
    lease.operator !== deployment.operator ||
    lease.deviceHash !== deviceHashHex
  ) {
    throw new Error(`lease #${leaseId} does not match the expected fresh active lease`);
  }
  txRows[txRows.length - 1]!.result = `lease #${leaseId}; Active; paid_days 0; token_days 0; total_days 14; start_count 0`;
  console.log(`  lease #${leaseId}`);

  // 2. Pay 7 days.
  console.log("2. pay 7 days");
  const beforePay1 = await balances();
  const pay1 = await submitStep(
    "pay 7 days",
    client.pay(customer.publicKey(), leaseId, PAYMENT_DAYS),
    customer,
    "customer pays 3.50 USDC directly to operator",
  );
  const afterPay1 = await balances();
  if (afterPay1.operator - beforePay1.operator !== PAYMENT_AMOUNT) {
    throw new Error("first pay: operator USDC delta is not +3.50");
  }
  if (beforePay1.customer - afterPay1.customer !== PAYMENT_AMOUNT) {
    throw new Error("first pay: customer USDC delta is not -3.50");
  }
  await assertContractZeroBalance("after first pay");
  if (typeof pay1.returnValue === "bigint" && pay1.returnValue !== PAYMENT_AMOUNT) {
    throw new Error(`pay returned ${pay1.returnValue}, expected ${PAYMENT_AMOUNT}`);
  }
  lease = await readLeaseRetry(client, leaseId);
  if (lease.status !== "active" || lease.paidDays !== 7 || lease.tokenDays !== 0) {
    throw new Error("first pay: lease state is not Active with paid_days 7 and token_days 0");
  }
  txRows[txRows.length - 1]!.result = `returned ${PAYMENT_AMOUNT} raw; paid_days 7; operator ${formatAmount7(beforePay1.operator)} → ${formatAmount7(afterPay1.operator)}; customer ${formatAmount7(beforePay1.customer)} → ${formatAmount7(afterPay1.customer)}; contract USDC 0`;

  // 7 (simulation-only negative checks) while the main lease is Active with one payment.
  console.log("3. negative checks on the active lease (simulation only, no fees)");
  negativeLines.push(
    `| ${await expectContractError("wrong customer pay (operator as source)", () => client.pay(operator.publicKey(), leaseId, 1), "NotCustomer")} | \`pay\` simulation |`,
    `| ${await expectContractError("wrong operator issue_token (customer as source)", () => client.issueToken(customer.publicKey(), leaseId, { kind: "days", days: 1, count: 2, token: "123456789" }), "NotOperator")} | \`issue_token\` simulation |`,
    `| ${await expectContractError("days token count + 3", () => client.issueToken(operator.publicKey(), leaseId, { kind: "days", days: 1, count: lease.lastTokenCount + 3, token: "123456789" }), "InvalidTokenCount")} | \`issue_token\` simulation |`,
    `| ${await expectContractError("ownership before full payment", () => client.issueToken(operator.publicKey(), leaseId, { kind: "ownership", days: 0, count: expectedNextCounts(lease.lastTokenCount).ownership, token: "123456789" }), "NotFullyPaid")} | \`issue_token\` simulation |`,
    `| ${await expectContractError("cancel after one payment", () => client.cancelLease(operator.publicKey(), leaseId), "LeaseHasPayments")} | \`cancel_lease\` simulation |`,
  );
  for (const line of negativeLines) console.log(`  ✓ ${line.replace(/^\| | \|.*$/g, "")}`);

  // 3. Issue the first days token.
  console.log("4. issue_token Days 7");
  const issueDecision = canIssueDays(lease);
  if (!issueDecision.ok || issueDecision.days !== 7) {
    throw new Error("credit for the first days token is not 7");
  }
  const days1 = generateDaysToken(device, lease.lastTokenCount, 7);
  if (
    !isNineDigitToken(days1.token) ||
    days1.count % 2 !== 0 ||
    !isValidNextCount(lease.lastTokenCount, days1.count, "days") ||
    days1.count !== expectedNextCounts(lease.lastTokenCount).days
  ) {
    throw new Error("first days token failed count/parity/9-digit checks");
  }
  const issue1 = await submitStep(
    "issue_token Days 7 (first)",
    client.issueToken(operator.publicKey(), leaseId, {
      kind: "days",
      days: 7,
      count: days1.count,
      token: days1.token,
    }),
    operator,
    `seq 1; token ${days1.token}; count ${days1.count} (even); value 7`,
  );
  const seq1 = Number(issue1.returnValue);
  lease = await readLeaseRetry(client, leaseId);
  if (seq1 !== 1 || lease.tokenDays !== 7 || lease.lastTokenCount !== days1.count || lease.tokenSeq !== 1) {
    throw new Error("first days token state mismatch on lease");
  }
  const record1 = await retry(() => client.getToken(leaseId, 1));
  if (
    record1.kind !== "days" ||
    record1.value !== 7 ||
    record1.count !== days1.count ||
    record1.token !== days1.token
  ) {
    throw new Error("first days token on-chain record mismatch");
  }
  txRows[txRows.length - 1]!.result = `seq 1; token ${days1.token}; count ${days1.count} (even, jump ${lease.startCount}→${days1.count}); value 7; token_days 7; last_token_count ${days1.count}`;
  const entered1 = enterToken(meter, days1.token);
  if (entered1.value !== 7 || entered1.count !== days1.count || meter.paygEnabled !== true) {
    throw new Error("first days token was not accepted by the official Meter");
  }
  const expirationAfterDays1 = meter.expirationDate;
  const daysLeftAfterFirst = (meter.expirationDate - Date.now()) / 86_400_000;
  if (daysLeftAfterFirst < 6.9 || daysLeftAfterFirst > 7.1) {
    throw new Error(`first days token left ${daysLeftAfterFirst.toFixed(2)} days, expected about 7`);
  }
  simulatorLines.push(
    `- Simulator enter \`${days1.token}\`: **accepted**; value 7, count ${entered1.count}, type ${entered1.type}; PAYGo on; daysLeft ≈ 7.`,
  );
  console.log(`  ✓ simulator accepted ${days1.token} (value 7, count ${entered1.count}, PAYGo on)`);

  // 4. Replay the same token: used, no extra days.
  console.log("5. replay first days token");
  const replay = enterToken(meter, days1.token);
  const replayView = simulatorView(meter, replay);
  if (
    replay.value !== -2 ||
    replay.count !== null ||
    replayView.result !== "used" ||
    meter.count !== days1.count ||
    meter.expirationDate !== expirationAfterDays1
  ) {
    throw new Error("replay of the first days token was not rejected as used/no extra days");
  }
  simulatorLines.push(
    `- Simulator replay \`${days1.token}\`: **used**; value -2, count null; meter count unchanged (${meter.count}); expiration unchanged (no extra days).`,
  );
  console.log("  ✓ replay rejected as used; count and expiration unchanged");

  // 5. Pay 7 more days.
  console.log("6. pay 7 more days");
  const beforePay2 = await balances();
  await submitStep(
    "pay 7 more days",
    client.pay(customer.publicKey(), leaseId, PAYMENT_DAYS),
    customer,
    "customer pays 3.50 USDC directly to operator",
  );
  const afterPay2 = await balances();
  if (afterPay2.operator - beforePay2.operator !== PAYMENT_AMOUNT) {
    throw new Error("second pay: operator USDC delta is not +3.50");
  }
  if (beforePay2.customer - afterPay2.customer !== PAYMENT_AMOUNT) {
    throw new Error("second pay: customer USDC delta is not -3.50");
  }
  await assertContractZeroBalance("after second pay");
  lease = await readLeaseRetry(client, leaseId);
  if (lease.status !== "active" || lease.paidDays !== 14 || lease.tokenDays !== 7) {
    throw new Error("second pay: lease state is not Active with paid_days 14 and token_days 7");
  }
  txRows[txRows.length - 1]!.result = `returned ${PAYMENT_AMOUNT} raw; paid_days 14; operator ${formatAmount7(beforePay2.operator)} → ${formatAmount7(afterPay2.operator)}; customer ${formatAmount7(beforePay2.customer)} → ${formatAmount7(afterPay2.customer)}; contract USDC 0`;

  // Overpay after full payment while still Active.
  negativeLines.push(
    `| ${await expectContractError("overpay after full payment", () => client.pay(customer.publicKey(), leaseId, 1), "ExceedsLease")} | \`pay\` simulation |`,
  );

  console.log("7. issue_token Days 7 (second)");
  const days2 = generateDaysToken(device, lease.lastTokenCount, 7);
  if (
    !isNineDigitToken(days2.token) ||
    days2.count % 2 !== 0 ||
    days2.count !== days1.count + 2 ||
    !isValidNextCount(lease.lastTokenCount, days2.count, "days")
  ) {
    throw new Error("second days token failed count/parity/9-digit checks");
  }
  const issue2 = await submitStep(
    "issue_token Days 7 (second)",
    client.issueToken(operator.publicKey(), leaseId, {
      kind: "days",
      days: 7,
      count: days2.count,
      token: days2.token,
    }),
    operator,
    `seq 2; token ${days2.token}; count ${days2.count} (even); value 7`,
  );
  if (Number(issue2.returnValue) !== 2) throw new Error("second days token seq is not 2");
  lease = await readLeaseRetry(client, leaseId);
  if (lease.tokenDays !== 14 || lease.lastTokenCount !== days2.count || lease.tokenSeq !== 2) {
    throw new Error("second days token state mismatch on lease");
  }
  const record2 = await retry(() => client.getToken(leaseId, 2));
  if (
    record2.kind !== "days" ||
    record2.value !== 7 ||
    record2.count !== days2.count ||
    record2.token !== days2.token
  ) {
    throw new Error("second days token on-chain record mismatch");
  }
  txRows[txRows.length - 1]!.result = `seq 2; token ${days2.token}; count ${days2.count} (even, jump ${days1.count}→${days2.count}); value 7; token_days 14; last_token_count ${days2.count}`;
  const entered2 = enterToken(meter, days2.token);
  if (entered2.value !== 7 || entered2.count !== days2.count || meter.paygEnabled !== true) {
    throw new Error("second days token was not accepted by the official Meter");
  }
  const daysLeftAfterSecond = (meter.expirationDate - Date.now()) / 86_400_000;
  if (daysLeftAfterSecond < 13.9 || daysLeftAfterSecond > 14.1) {
    throw new Error(`second days token left ${daysLeftAfterSecond.toFixed(2)} days, expected about 14`);
  }
  simulatorLines.push(
    `- Simulator enter \`${days2.token}\`: **accepted**; value 7, count ${entered2.count}, type ${entered2.type}; PAYGo on; daysLeft ≈ 14.`,
  );
  console.log(`  ✓ simulator accepted ${days2.token} (value 7, count ${entered2.count})`);

  // 6. Ownership token (998).
  console.log("8. issue_token Ownership (998)");
  const ownership = generateOwnershipToken(device, lease.lastTokenCount);
  if (
    !isNineDigitToken(ownership.token) ||
    ownership.count % 2 !== 1 ||
    ownership.count !== days2.count + 1 ||
    !isValidNextCount(lease.lastTokenCount, ownership.count, "ownership")
  ) {
    throw new Error("ownership token failed count/parity/9-digit checks");
  }
  const issueOwnership = await submitStep(
    "issue_token Ownership",
    client.issueToken(operator.publicKey(), leaseId, {
      kind: "ownership",
      days: 0,
      count: ownership.count,
      token: ownership.token,
    }),
    operator,
    `seq 3; token ${ownership.token}; count ${ownership.count} (odd); value 998`,
  );
  if (Number(issueOwnership.returnValue) !== 3) throw new Error("ownership token seq is not 3");
  lease = await readLeaseRetry(client, leaseId);
  if (
    lease.status !== "owned" ||
    lease.lastTokenCount !== ownership.count ||
    lease.tokenSeq !== 3 ||
    lease.paidDays !== TOTAL_DAYS ||
    lease.tokenDays !== TOTAL_DAYS
  ) {
    throw new Error("ownership token state mismatch on lease");
  }
  const record3 = await retry(() => client.getToken(leaseId, 3));
  if (
    record3.kind !== "ownership" ||
    record3.value !== 998 ||
    record3.count !== ownership.count ||
    record3.token !== ownership.token
  ) {
    throw new Error("ownership token on-chain record mismatch");
  }
  txRows[txRows.length - 1]!.result = `seq 3; token ${ownership.token}; count ${ownership.count} (odd, jump ${days2.count}→${ownership.count}); value 998; status Owned; token_days 14 = paid_days 14 = total_days 14`;
  const enteredOwnership = enterToken(meter, ownership.token);
  if (enteredOwnership.value !== 998 || enteredOwnership.count !== ownership.count || meter.paygEnabled !== false) {
    throw new Error("ownership token did not disable PAYGo in the official Meter");
  }
  simulatorLines.push(
    `- Simulator enter \`${ownership.token}\`: **accepted**; value 998, count ${enteredOwnership.count}, type ${enteredOwnership.type}; \`paygEnabled = false\`; device owned.`,
  );
  console.log(`  ✓ simulator accepted ${ownership.token} (998); PAYGo disabled`);

  // 7. Negative checks after Owned.
  console.log("9. negative checks after Owned (simulation only, no fees)");
  negativeLines.push(
    `| ${await expectContractError("pay after Owned", () => client.pay(customer.publicKey(), leaseId, 1), "LeaseNotActive")} | \`pay\` simulation |`,
    `| ${await expectContractError("issue_token after Owned", () => client.issueToken(operator.publicKey(), leaseId, { kind: "days", days: 1, count: lease.lastTokenCount + 2, token: "123456789" }), "LeaseNotActive")} | \`issue_token\` simulation |`,
  );

  // 8. Create a second lease, cancel it, simulate pay after cancel.
  console.log("10. create and cancel a second lease");
  const cancelSerial = `${serial}-CANCEL`;
  const cancelCreate = await submitStep(
    "create_lease (cancel test)",
    client.createLease(operator.publicKey(), {
      customer: customer.publicKey(),
      deviceHash: deviceHash(cancelSerial),
      pricePerDay7: PRICE_PER_DAY,
      totalDays: TOTAL_DAYS,
      startCount: 0,
    }),
    operator,
    "second lease created for cancel check",
  );
  const cancelLeaseId = Number(cancelCreate.returnValue);
  if (!Number.isSafeInteger(cancelLeaseId) || cancelLeaseId <= 0 || cancelLeaseId === leaseId) {
    throw new Error("second lease did not get a fresh lease id");
  }
  txRows[txRows.length - 1]!.result = `lease #${cancelLeaseId}; Active; paid_days 0; total_days 14`;
  await submitStep(
    "cancel_lease",
    client.cancelLease(operator.publicKey(), cancelLeaseId),
    operator,
    `lease #${cancelLeaseId} cancelled`,
  );
  const cancelledLease = await readLeaseRetry(client, cancelLeaseId);
  if (cancelledLease.status !== "cancelled") {
    throw new Error(`lease #${cancelLeaseId} is not cancelled after cancel_lease`);
  }
  negativeLines.push(
    `| ${await expectContractError("pay after cancel", () => client.pay(customer.publicKey(), cancelLeaseId, 1), "LeaseNotActive")} | \`pay\` simulation on cancelled lease #${cancelLeaseId} |`,
  );
  console.log("  ✓ cancelled lease rejects pay with LeaseNotActive");

  // 9. Final checks.
  const finalBalances = await balances();
  await assertContractZeroBalance("final");
  const finalLease = await readLeaseRetry(client, leaseId);
  if (
    finalLease.status !== "owned" ||
    finalLease.paidDays !== 14 ||
    finalLease.tokenDays !== 14 ||
    finalLease.lastTokenCount !== ownership.count ||
    finalLease.tokenSeq !== 3
  ) {
    throw new Error("final main lease state is not the expected Owned state");
  }
  const finalLeaseCount = await retry(() => client.leaseCount());
  if (finalLeaseCount !== initialLeaseCount + 2) {
    throw new Error(`lease count moved from ${initialLeaseCount} to ${finalLeaseCount}, expected +2`);
  }
  if (initialCustomer.asset - finalBalances.customer !== PAYMENT_AMOUNT * 2n) {
    throw new Error("final customer USDC delta is not -7.00");
  }
  if (finalBalances.operator - initialOperator.asset !== PAYMENT_AMOUNT * 2n) {
    throw new Error("final operator USDC delta is not +7.00");
  }
  const finalTokens = await retry(() => client.listTokens(leaseId));
  if (finalTokens.length !== 3) throw new Error(`lease #${leaseId} has ${finalTokens.length} tokens, expected 3`);

  console.log("");
  console.log(`E2E PASS: leases #${leaseId} (Owned) and #${cancelLeaseId} (Cancelled).`);
  console.log(`USDC: operator ${formatAmount7(initialOperator.asset)} → ${formatAmount7(finalBalances.operator)}; demo customer ${formatAmount7(initialCustomer.asset)} → ${formatAmount7(finalBalances.customer)}; contract 0.`);
  console.log(`Tokens: ${days1.token} (count ${days1.count}), ${days2.token} (count ${days2.count}), ${ownership.token} (count ${ownership.count}, 998).`);
  console.log("Testnet only. Testnet USDC has no value.");

  const lines: string[] = [
    `Fresh run using operator \`${deployment.operator}\` and demo customer \`${deployment.demoCustomer}\`; fresh device serial \`${serial}\`; \`device_hash = SHA-256(serial) = ${deviceHashHex}\`; device key never printed or stored in this file.`,
    `Lease #${leaseId}: 14 days at 0.50 USDC/day (5,000,000 raw/day), start_count 0, total paid 14 days (7.00 USDC).`,
    "",
    "| Step | Tx hash | Result / proves |",
    "|---|---|---|",
    ...txRows.map((row) => `| ${row.step} | \`${row.hash}\` | ${row.result} |`),
    "",
    "- Tx links:",
    ...txRows.map((row) => `  - ${row.step}: ${row.link}`),
    "",
    ...simulatorLines,
    "",
    "### Negative checks (simulation only, no fees)",
    "",
    "| Negative check | Result | How |",
    "|---|---|---|",
    ...negativeLines,
    "",
    "### Simulator and balances",
    "",
    `- Official OpenPAYGO \`Meter\` final state: \`paygEnabled = false\`, \`lastCount = ${meter.count}\`, entered final token 998.`,
    `- Balances: operator USDC ${formatAmount7(initialOperator.asset)} → ${formatAmount7(finalBalances.operator)} (+7.00); demo customer USDC ${formatAmount7(initialCustomer.asset)} → ${formatAmount7(finalBalances.customer)} (-7.00); contract USDC 0 before, after each payment, and final.`,
    `- Lease #${leaseId}: status Owned; paid_days 14; token_days 14; last_token_count ${ownership.count}; token_seq 3; on-chain token records: 3 (\`${days1.token}\` value 7 count ${days1.count}; \`${days2.token}\` value 7 count ${days2.count}; \`${ownership.token}\` value 998 count ${ownership.count}).`,
    `- Lease #${cancelLeaseId}: Active → Cancelled; simulated \`pay\` returned \`LeaseNotActive\`. \`lease_count\`: ${initialLeaseCount} → ${finalLeaseCount}.`,
    "- What this proves: fresh leases and devices on testnet; customer-signed pay moves testnet USDC directly to the operator with contract balance 0; operator-signed days and ownership tokens follow count/parity rules; the official OpenPAYGO Meter accepts them, rejects replay, and disables PAYGo on 998; the contract enforces all negative rules in simulation.",
    "- Limits: the simulator is simulated hardware using the official OpenPAYGO decoder, not a hardware test. The contract does not verify token digits. Testnet only; testnet USDC has no value.",
  ];
  appendEvidence(`Step 5: e2e testnet flow (leases #${leaseId}, #${cancelLeaseId})`, lines);
  console.log("Evidence appended to docs/evidence.md.");
}

void mainWrapper(main);
