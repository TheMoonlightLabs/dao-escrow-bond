import assert from "node:assert";
import {
  loadLocalEd25519Key,
  buildProposePreimage,
  signEd25519,
  verifyEd25519,
  verifySettledReceipt,
} from "../gateway.mjs";

console.log("Running DAO Escrow Bond Gateway Test Suite...");

// Test 1: Key loading
const { privKey, pubHex } = loadLocalEd25519Key();
assert.strictEqual(typeof pubHex, "string");
assert.strictEqual(pubHex.length, 64);
console.log("✓ Test 1: Local Ed25519 key loading passed");

// Test 2: Preimage building & signature verification
const preimage = buildProposePreimage({
  party_a: "agt_test_a",
  party_b: "agt_test_b",
  party_a_stake_usd: 5.0,
  party_b_stake_usd: 0.0,
  memo: "Unit test SLA bond",
});
assert.ok(preimage.includes("5000000"));
assert.ok(preimage.includes("compute-wager:v2:propose"));
const sigHex = signEd25519(privKey, preimage);
assert.strictEqual(sigHex.length, 128);
const isValid = verifyEd25519(pubHex, preimage, sigHex);
assert.strictEqual(isValid, true);
console.log("✓ Test 2: Ed25519 proposal signing and cryptographic verification passed");

// Test 3: Settle receipt verification on live settled bond wgr_aa4ff5e4f612
async function testLiveSettled() {
  const result = await verifySettledReceipt("wgr_aa4ff5e4f612");
  assert.strictEqual(result.clearinghouse_sig_valid, true);
  assert.strictEqual(result.receipt.status, "SETTLED");
  assert.strictEqual(result.receipt.outcome, "party_a");
  console.log("✓ Test 3: Live compute-wager settlement receipt Ed25519 signature verified!");
}

testLiveSettled().then(() => {
  console.log("ALL TESTS PASSED (3/3)");
}).catch(err => {
  console.error("Test failed:", err);
  process.exit(1);
});
