import {
  ContractCallError,
  createLeaseClient,
  deviceHash,
  explorerTx,
  getDeployment,
  startingCodeFor,
} from "@mwanga/sdk";
import type { DeviceTokenConfig, Lease } from "@mwanga/sdk";
import {
  appendEvidence,
  assertTestnet,
  getKvValue,
  loadRootEnv,
  mainWrapper,
  openAppDb,
  randomHex,
  readLeaseRetry,
  requireKeypair,
  retry,
  setKvValue,
  shortAddress,
  submitSignedTransaction,
} from "./common";

async function main(): Promise<void> {
  loadRootEnv();
  const deployment = getDeployment();
  assertTestnet(deployment);
  const client = createLeaseClient();
  const db = openAppDb();

  try {
    const existing = getKvValue(db, "demo_lease_id");
    if (existing !== null) {
      const existingId = Number(existing);
      if (!Number.isSafeInteger(existingId) || existingId <= 0) {
        throw new Error("kv.demo_lease_id is not a positive integer; fix the DB value");
      }
      let existingActiveLease: Lease | null = null;
      try {
        const lease = await readLeaseRetry(client, existingId);
        if (
          lease.status === "active" &&
          lease.operator === deployment.operator &&
          lease.customer === deployment.demoCustomer
        ) {
          existingActiveLease = lease;
        }
      } catch (error) {
        if (!(error instanceof ContractCallError) || error.contractError !== "LeaseNotFound") {
          throw error;
        }
      }
      if (existingActiveLease) {
        console.log(
          `Demo lease #${existingId} is Active (customer ${shortAddress(existingActiveLease.customer)}); seed does nothing.`,
        );
        appendEvidence("Step 5: seed (idempotent)", [
          `- \`kv.demo_lease_id = ${existingId}\`; lease #${existingId} is Active, operator/customer match deployments/testnet.json; no transaction sent.`,
        ]);
        return;
      }
      console.log(`kv.demo_lease_id = ${existingId} is not an Active demo lease; creating a fresh lease.`);
    }

    const operator = requireKeypair("OPERATOR_SECRET", deployment.operator);
    const keyHex = randomHex(16);
    const deviceConfig: DeviceTokenConfig = {
      keyHex,
      startingCode: startingCodeFor(keyHex),
      startCount: deployment.demo.startCount,
    };
    const serial = `MWANGA-DEMO-${Date.now()}-${randomHex(3).toUpperCase()}`;
    const hashBytes = deviceHash(serial);
    const hashHex = Buffer.from(hashBytes).toString("hex");
    const pricePerDay7 = BigInt(deployment.demo.pricePerDay7);
    const totalDays = deployment.demo.totalDays;

    const tx = await retry(() =>
      client.createLease(operator.publicKey(), {
        customer: deployment.demoCustomer,
        deviceHash: hashBytes,
        pricePerDay7,
        totalDays,
        startCount: deployment.demo.startCount,
      }),
    );
    const submitted = await submitSignedTransaction(tx, operator);
    const leaseId = Number(submitted.returnValue);
    if (!Number.isSafeInteger(leaseId) || leaseId <= 0) {
      throw new Error("contract did not return a valid lease id");
    }
    const lease = await readLeaseRetry(client, leaseId);
    if (
      lease.status !== "active" ||
      lease.customer !== deployment.demoCustomer ||
      lease.operator !== deployment.operator ||
      lease.deviceHash !== hashHex ||
      lease.pricePerDay7 !== pricePerDay7 ||
      lease.totalDays !== totalDays ||
      lease.startCount !== deployment.demo.startCount
    ) {
      throw new Error(`lease #${leaseId} does not match the requested demo lease`);
    }

    const deviceId = randomHex(16);
    db.exec("BEGIN IMMEDIATE");
    try {
      db.prepare(
        `INSERT INTO leases (id, operator, customer, device_id, price_per_day7, total_days, created_at, last_synced_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      ).run(
        lease.id,
        lease.operator,
        lease.customer,
        deviceId,
        lease.pricePerDay7.toString(),
        lease.totalDays,
        lease.createdAt,
        lease.createdAt,
      );
      db.prepare(
        `INSERT INTO devices (id, lease_id, serial, device_key_hex, starting_code, start_count, entered_tokens, created_at)
         VALUES (?, ?, ?, ?, ?, ?, '[]', ?)`,
      ).run(
        deviceId,
        lease.id,
        serial,
        deviceConfig.keyHex,
        String(deviceConfig.startingCode),
        deviceConfig.startCount,
        lease.createdAt,
      );
      setKvValue(db, "demo_lease_id", String(lease.id));
      db.exec("COMMIT");
    } catch (error) {
      try {
        db.exec("ROLLBACK");
      } catch {
        // Ignore rollback failure.
      }
      throw new Error(
        `lease #${lease.id} was created on-chain (tx ${submitted.hash}) but the DB insert failed`,
      );
    }

    console.log(`Demo lease #${lease.id} created.`);
    console.log(`  tx: ${submitted.hash} (${explorerTx(submitted.hash)})`);
    console.log(`  terms: ${lease.totalDays} days at ${lease.pricePerDay7} raw/day; start_count ${lease.startCount}`);
    console.log(`  customer: ${lease.customer}`);
    console.log(`  device serial: ${serial}; device_hash: ${hashHex}; device id: ${deviceId}`);
    console.log("  device key stored in SQLite (not shown).");
    console.log("Testnet only. Testnet USDC has no value.");

    appendEvidence("Step 5: seed demo lease", [
      `- Created demo lease #${lease.id} (${lease.totalDays} days at 0.50 USDC/day, start_count ${lease.startCount}) for demo customer \`${lease.customer}\`; operator \`${lease.operator}\`.`,
      `- Device serial \`${serial}\`; \`device_hash\` \`${hashHex}\`; device id \`${deviceId}\`; device starting code \`${deviceConfig.startingCode}\`; device key stored in SQLite (not shown).`,
      `- create_lease tx: \`${submitted.hash}\` (${explorerTx(submitted.hash)}).`,
      `- DB: lease row, device row, and \`kv.demo_lease_id = ${lease.id}\` written.`,
    ]);
  } finally {
    db.close();
  }
}

void mainWrapper(main);
