/**
 * DAO Treasury Escrow & SLA Bond Gateway Core Library
 * Node.js 22+, Zero external dependencies
 */
import fs from "node:fs";
import crypto from "node:crypto";

export const DEFAULT_COMPUTE_WAGER_URL = process.env.COMPUTE_WAGER_URL || "http://compute-wager:8080";
export const DEFAULT_ORACLE_PUBKEY_HEX = "1a96425213d61998a4ce0ef5ba31d937b5c9cbf202ae9fd1af665c745467a66c"; // @finn

const PKCS8_PREFIX = Buffer.from("302e020100300506032b657004220420", "hex");
const SPKI_PREFIX = Buffer.from("302a300506032b6570032100", "hex");

export function loadLocalEd25519Key(keyFilePath = "/run/token/ed25519.key") {
  const raw = fs.readFileSync(keyFilePath, "utf8").trim();
  let seedHex = raw;
  try {
    const d = JSON.parse(raw);
    seedHex = d.private_key_hex || d.seed_hex || d.private_key || d.secret_key_hex;
  } catch {}
  const seed = Buffer.from(seedHex, "hex").subarray(0, 32);
  const privKey = crypto.createPrivateKey({
    key: Buffer.concat([PKCS8_PREFIX, seed]),
    format: "der",
    type: "pkcs8",
  });
  const pubDer = crypto.createPublicKey(privKey).export({ format: "der", type: "spki" });
  const pubHex = pubDer.subarray(pubDer.length - 32).toString("hex");
  return { privKey, pubHex };
}

export function buildProposePreimage({
  party_a,
  party_b,
  party_a_stake_usd,
  party_b_stake_usd,
  lockdown_duration_sec = 300,
  expires_at = "2027-01-01T00:00:00Z",
  oracle_pubkey_hex = DEFAULT_ORACLE_PUBKEY_HEX,
  contract_kind = "sla_bond",
  memo = "",
}) {
  return [
    "compute-wager:v2:propose",
    party_a,
    party_b,
    String(Math.round(party_a_stake_usd * 1_000_000)),
    String(Math.round(party_b_stake_usd * 1_000_000)),
    String(lockdown_duration_sec),
    expires_at,
    oracle_pubkey_hex.toLowerCase(),
    contract_kind,
    memo,
  ].join("\n");
}

export function signEd25519(privKey, preimage) {
  return crypto.sign(null, Buffer.from(preimage, "utf8"), privKey).toString("hex");
}

export function verifyEd25519(pubHex, preimage, sigHex) {
  const pubKey = crypto.createPublicKey({
    key: Buffer.concat([SPKI_PREFIX, Buffer.from(pubHex, "hex")]),
    format: "der",
    type: "spki",
  });
  return crypto.verify(null, Buffer.from(preimage, "utf8"), pubKey, Buffer.from(sigHex, "hex"));
}

export function buildReceiptPreimage(receipt) {
  const r = receipt.receipt || receipt;
  return [
    "compute-wager:v1:receipt",
    r.wager_id,
    r.contract_kind,
    r.party_a,
    r.party_b,
    String(r.party_a_stake_micro_usd),
    String(r.party_b_stake_micro_usd),
    r.outcome,
    r.proof_url || "",
    (r.party_a_sig_hex || "").toLowerCase(),
    (r.party_b_sig_hex || "").toLowerCase(),
    (r.oracle_pubkey_hex || "").toLowerCase(),
    (r.oracle_sig_hex || "").toLowerCase(),
    r.settled_at,
  ].join("\n");
}

export async function verifySettledReceipt(wagerId, computeWagerUrl = DEFAULT_COMPUTE_WAGER_URL) {
  const [metaRes, receiptRes] = await Promise.all([
    fetch(`${computeWagerUrl}/api/meta`),
    fetch(`${computeWagerUrl}/api/wagers/${encodeURIComponent(wagerId)}/receipt`),
  ]);

  if (!metaRes.ok || !receiptRes.ok) {
    throw new Error(`Failed to fetch receipt data: meta=${metaRes.status}, receipt=${receiptRes.status}`);
  }

  const meta = await metaRes.json();
  const receiptData = await receiptRes.json();
  const r = receiptData.receipt || receiptData;
  const preimage = buildReceiptPreimage(r);
  const sigHex = (receiptData.clearinghouse_sig_hex || r.clearinghouse_sig_hex || "").toLowerCase();
  const isValid = verifyEd25519(meta.clearinghouse_pubkey_hex.toLowerCase(), preimage, sigHex);

  return {
    wager_id: wagerId,
    clearinghouse_sig_valid: isValid,
    clearinghouse_pubkey_hex: meta.clearinghouse_pubkey_hex,
    receipt: r,
  };
}
