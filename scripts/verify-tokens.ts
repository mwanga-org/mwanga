import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import * as TokenLib from "openpayg-token-node";
import {
  createSimulator,
  enterToken,
  generateDaysToken,
  generateOwnershipToken,
  isNineDigitToken,
  type DeviceTokenConfig,
  type EnterResult,
} from "@mwanga/sdk";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const VECTORS_PATH = path.join(ROOT, "packages/sdk/src/vectors/sample_tokens.json");
const GOLDEN_PATH = path.join(ROOT, "packages/sdk/src/token.golden.json");

interface Vector {
  serial_number: string;
  starting_code: number;
  key: string;
  count: number;
  token_type: "ADD_TIME" | "SET_TIME" | "DISABLE_PAYG" | "COUNTER_SYNC";
  value_raw: number | null;
  restricted_digit_set: boolean;
  extended_token: boolean;
  new_count: number;
  token: string;
}

interface GoldenFixture {
  device: { keyHex: string; startingCode: number; startCount: number };
  tokens: Array<{
    kind: "days" | "ownership";
    value: number;
    prevCount: number;
    count: number;
    token: string;
  }>;
  simulator: {
    entered: Array<{ value: number; count: number; type: number }>;
    paygEnabled: boolean;
    lastCount: number;
  };
}

const vectors: Vector[] = JSON.parse(readFileSync(VECTORS_PATH, "utf8"));
const golden: GoldenFixture = JSON.parse(readFileSync(GOLDEN_PATH, "utf8"));
const failures: string[] = [];

function check(ok: boolean, message: string): boolean {
  if (!ok) failures.push(message);
  return ok;
}

function vectorMode(type: Vector["token_type"]) {
  return type === "ADD_TIME"
    ? TokenLib.constants.TOKEN_TYPE_ADD_TIME
    : TokenLib.constants.TOKEN_TYPE_SET_TIME;
}

function vectorValue(vector: Vector): number {
  if (vector.token_type === "ADD_TIME" || vector.token_type === "SET_TIME") {
    if (vector.value_raw === null) throw new Error("Vector is missing value_raw");
    return vector.value_raw;
  }
  if (vector.token_type === "DISABLE_PAYG") return TokenLib.constants.PAYG_DISABLE_VALUE;
  return TokenLib.constants.COUNTER_SYNC_VALUE;
}

// 1. Official 80-vector corpus: encode and decode through the pinned library.
let encodePass = 0;
let decodePass = 0;
let extendedCount = 0;
let restrictedCount = 0;
for (const vector of vectors) {
  if (vector.extended_token) extendedCount += 1;
  if (vector.restricted_digit_set) restrictedCount += 1;
  try {
    const key = TokenLib.keyFromHex(vector.key);
    const mode = vectorMode(vector.token_type);
    const value = vectorValue(vector);
    const encoded = vector.extended_token
      ? TokenLib.generateExtendedToken({
          key,
          startingCode: vector.starting_code,
          value,
          count: vector.count,
          mode,
          restrictedDigitSet: vector.restricted_digit_set,
        })
      : TokenLib.generateToken({
          key,
          startingCode: vector.starting_code,
          value,
          count: vector.count,
          mode,
          restrictedDigitSet: vector.restricted_digit_set,
        });
    if (
      check(
        encoded.token === vector.token && encoded.newCount === vector.new_count,
        `vector ${vector.serial_number} ${vector.token_type} encode mismatch`,
      )
    ) {
      encodePass += 1;
    }

    const decoded = vector.extended_token
      ? TokenLib.decodeExtendedToken({
          token: vector.token,
          key,
          startingCode: vector.starting_code,
          lastCount: vector.count,
          restrictedDigitSet: vector.restricted_digit_set,
        })
      : TokenLib.decodeToken({
          token: vector.token,
          key,
          startingCode: vector.starting_code,
          lastCount: vector.count,
          restrictedDigitSet: vector.restricted_digit_set,
        });
    if (
      check(
        decoded.value === value && decoded.count === vector.new_count && decoded.type === mode,
        `vector ${vector.serial_number} ${vector.token_type} decode mismatch`,
      )
    ) {
      decodePass += 1;
    }
  } catch {
    failures.push(`vector ${vector.serial_number} ${vector.token_type} threw an error`);
  }
}
check(vectors.length === 80, `official vectors count is ${vectors.length}, expected 80`);
check(encodePass === vectors.length, `vector encode passed ${encodePass}/${vectors.length}`);
check(decodePass === vectors.length, `vector decode passed ${decodePass}/${vectors.length}`);

// 2. Lifecycle scenario through the wrapper, the official Meter and the library.
const device: DeviceTokenConfig = {
  keyHex: golden.device.keyHex,
  startingCode: golden.device.startingCode,
  startCount: golden.device.startCount,
};
const key = TokenLib.keyFromHex(device.keyHex);
const startingCode = Number(device.startingCode);
const meter = createSimulator(device);
const lifecycleRows: Array<{ step: string; token: string; count: number; result: string; ok: boolean }> = [];

function lifecycleStep(
  step: string,
  result: EnterResult | null,
  expected: EnterResult | { value: -2 | null; count: null; type: null },
  count: number,
) {
  const ok =
    result !== null &&
    result.value === expected.value &&
    result.count === expected.count &&
    result.type === expected.type;
  lifecycleRows.push({
    step,
    token: "",
    count,
    result: result === null ? "null" : JSON.stringify(result),
    ok,
  });
  check(ok, `lifecycle ${step}: unexpected Meter result`);
}

const buy30 = generateDaysToken(device, 0, 30);
check(
  buy30.token === "399845819" && buy30.count === 2,
  `lifecycle buy 30: expected 399845819/2, got ${buy30.token}/${buy30.count}`,
);
lifecycleStep("buy 30 days", enterToken(meter, buy30.token), { value: 30, count: 2, type: TokenLib.constants.TOKEN_TYPE_ADD_TIME }, buy30.count);
lifecycleRows[lifecycleRows.length - 1].token = buy30.token;

const replay = enterToken(meter, buy30.token);
lifecycleStep("replay same token", replay, { value: -2, count: null, type: null }, 2);
lifecycleRows[lifecycleRows.length - 1].token = buy30.token;
check(meter.count === 2, `lifecycle replay changed meter count to ${meter.count}`);

const buy7 = generateDaysToken(device, 2, 7);
check(
  buy7.token === "395084796" && buy7.count === 4,
  `lifecycle buy 7: expected 395084796/4, got ${buy7.token}/${buy7.count}`,
);
lifecycleStep("buy 7 more days", enterToken(meter, buy7.token), { value: 7, count: 4, type: TokenLib.constants.TOKEN_TYPE_ADD_TIME }, buy7.count);
lifecycleRows[lifecycleRows.length - 1].token = buy7.token;

const supportServer = new TokenLib.Server({ key, startingCode, startingCount: 4 });
const support = supportServer.generateTokenForValue(10, TokenLib.constants.TOKEN_TYPE_SET_TIME);
check(support === "867735799" && supportServer.count === 5, `lifecycle support correction mismatch: ${support}/${supportServer.count}`);
lifecycleStep("support correction (Set Time 10)", enterToken(meter, support), { value: 10, count: 5, type: TokenLib.constants.TOKEN_TYPE_SET_TIME }, supportServer.count);
lifecycleRows[lifecycleRows.length - 1].token = support;

const addA = generateDaysToken(device, 5, 5);
const addB = generateDaysToken(device, 6, 3);
check(addA.token === "751851794" && addA.count === 6, `lifecycle out-of-order A mismatch: ${addA.token}/${addA.count}`);
check(addB.token === "922643792" && addB.count === 8, `lifecycle out-of-order B mismatch: ${addB.token}/${addB.count}`);
lifecycleStep("out-of-order B (3 days, count 8)", enterToken(meter, addB.token), { value: 3, count: 8, type: TokenLib.constants.TOKEN_TYPE_ADD_TIME }, addB.count);
lifecycleRows[lifecycleRows.length - 1].token = addB.token;
lifecycleStep("older add-time A (5 days, count 6)", enterToken(meter, addA.token), { value: 5, count: 6, type: TokenLib.constants.TOKEN_TYPE_ADD_TIME }, addA.count);
lifecycleRows[lifecycleRows.length - 1].token = addA.token;
check(meter.count === 8, `lifecycle out-of-order meter count is ${meter.count}, expected 8`);

const disable = generateOwnershipToken(device, 8);
check(
  disable.token === "415340787" && disable.count === 9,
  `lifecycle disable mismatch: ${disable.token}/${disable.count}`,
);
lifecycleStep("disable PAYGo (998)", enterToken(meter, disable.token), { value: 998, count: 9, type: TokenLib.constants.TOKEN_TYPE_SET_TIME }, disable.count);
lifecycleRows[lifecycleRows.length - 1].token = disable.token;
check(meter.paygEnabled === false, "lifecycle 998 did not disable PAYGo");

const reactivateServer = new TokenLib.Server({ key, startingCode, startingCount: 9 });
const reactivate = reactivateServer.generateTokenForValue(14, TokenLib.constants.TOKEN_TYPE_SET_TIME);
check(reactivate === "799278803" && reactivateServer.count === 11, `lifecycle re-activate mismatch: ${reactivate}/${reactivateServer.count}`);
lifecycleStep("re-activate (Set Time 14)", enterToken(meter, reactivate), { value: 14, count: 11, type: TokenLib.constants.TOKEN_TYPE_SET_TIME }, reactivateServer.count);
lifecycleRows[lifecycleRows.length - 1].token = reactivate;
check(meter.paygEnabled === true, "lifecycle re-activate did not enable PAYGo");
check(meter.count === 11 && reactivateServer.count === 11, `lifecycle lockstep mismatch: meter=${meter.count}, server=${reactivateServer.count}`);

// 3. Golden fixtures generated in S1; tokens must match exactly.
const goldenDevice: DeviceTokenConfig = {
  keyHex: golden.device.keyHex,
  startingCode: golden.device.startingCode,
  startCount: golden.device.startCount,
};
const goldenMeter = createSimulator(goldenDevice);
const goldenRows: Array<{ step: string; kind: string; token: string; count: number; result: string; ok: boolean }> = [];

for (const [index, row] of golden.tokens.entries()) {
  const generated =
    row.kind === "days"
      ? generateDaysToken(goldenDevice, row.prevCount, row.value)
      : generateOwnershipToken(goldenDevice, row.prevCount);
  const expectedEntered = golden.simulator.entered[index];
  const entered = enterToken(goldenMeter, generated.token);
  const ok =
    generated.token === row.token &&
    generated.count === row.count &&
    isNineDigitToken(generated.token) &&
    entered.value === expectedEntered.value &&
    entered.count === expectedEntered.count &&
    entered.type === expectedEntered.type;
  check(
    ok,
    `golden ${row.kind} ${row.value}: expected ${row.token}/${row.count}/${JSON.stringify(expectedEntered)}, got ${generated.token}/${generated.count}/${JSON.stringify(entered)}`,
  );
  goldenRows.push({
    step: `${index + 1} ${row.kind} ${row.kind === "ownership" ? "998" : row.value}`,
    kind: row.kind,
    token: generated.token,
    count: generated.count,
    result: JSON.stringify(entered),
    ok,
  });
}
check(goldenMeter.paygEnabled === golden.simulator.paygEnabled, "golden final paygEnabled mismatch");
check(goldenMeter.count === golden.simulator.lastCount, "golden final lastCount mismatch");

// 4. Report.
console.log("Mwanga token verification (openpayg-token-node 1.0.0)\n");
console.log("Official vectors");
console.log(`  total: ${vectors.length} (expected 80)`);
console.log(`  encode: ${encodePass}/${vectors.length}`);
console.log(`  decode: ${decodePass}/${vectors.length}`);
console.log(`  extended: ${extendedCount}; restricted digit set: ${restrictedCount}\n`);

console.log("Lifecycle scenario");
console.log("| Step | Token | Count | Meter result | Status |");
console.log("|---|---|---|---|---|");
for (const row of lifecycleRows) {
  console.log(`| ${row.step} | \`${row.token}\` | ${row.count} | ${row.result} | ${row.ok ? "PASS" : "FAIL"} |`);
}

console.log("\nGolden fixtures");
console.log("| Step | Kind | Token | Count | Meter result | Status |");
console.log("|---|---|---|---|---|---|");
for (const row of goldenRows) {
  console.log(`| ${row.step} | ${row.kind} | \`${row.token}\` | ${row.count} | ${row.result} | ${row.ok ? "PASS" : "FAIL"} |`);
}

if (failures.length > 0) {
  console.error(`\nFAIL: ${failures.length} verification failure(s)`);
  for (const failure of failures) console.error(`  - ${failure}`);
  process.exit(1);
}

console.log("\nPASS: 80/80 vectors encode and decode; lifecycle scenario and golden fixtures match.");
