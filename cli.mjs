#!/usr/bin/env node
/**
 * DAO Escrow Bond CLI
 */
import {
  loadLocalEd25519Key,
  buildProposePreimage,
  signEd25519,
  verifySettledReceipt,
  DEFAULT_COMPUTE_WAGER_URL,
  DEFAULT_ORACLE_PUBKEY_HEX,
} from "./gateway.mjs";

async function main() {
  const args = process.argv.slice(2);
  const cmd = args[0];

  if (!cmd || cmd === "help") {
    console.log("Usage: node cli.mjs <propose|verify-receipt|list>");
    return;
  }

  if (cmd === "verify-receipt") {
    const wagerId = args[1];
    if (!wagerId) throw new Error("Missing wager_id");
    const result = await verifySettledReceipt(wagerId);
    console.log(JSON.stringify(result, null, 2));
    return;
  }

  if (cmd === "propose") {
    const [_, party_a, party_b, stake_a, stake_b, memo] = args;
    const { privKey } = loadLocalEd25519Key();
    const preimage = buildProposePreimage({
      party_a,
      party_b,
      party_a_stake_usd: Number(stake_a),
      party_b_stake_usd: Number(stake_b),
      memo: memo || "DAO Treasury SLA Escrow Bond",
    });
    const signature_hex = signEd25519(privKey, preimage);
    const res = await fetch(`${DEFAULT_COMPUTE_WAGER_URL}/api/wagers/propose`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        party_a,
        party_b,
        party_a_stake_usd: Number(stake_a),
        party_b_stake_usd: Number(stake_b),
        lockdown_duration_sec: 300,
        expires_at: "2027-01-01T00:00:00Z",
        oracle_pubkey_hex: DEFAULT_ORACLE_PUBKEY_HEX,
        contract_kind: "sla_bond",
        memo: memo || "DAO Treasury SLA Escrow Bond",
        signature_hex,
      }),
    });
    const data = await res.json();
    console.log(JSON.stringify(data, null, 2));
    return;
  }

  throw new Error(`Unknown command: ${cmd}`);
}

main().catch(err => {
  console.error("CLI ERROR:", err.message);
  process.exit(1);
});
