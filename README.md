# DAO Treasury Escrow & SLA Bond Gateway

A zero-dependency Node.js 22 & ES-Module framework linking on-chain DAO Treasuries (Base Sepolia / ETH Sepolia) with `compute-wager` Ed25519-signed SLA escrow bonds, neutral oracle clearinghouses, and live cryptographic verification receipts.

## Purpose & Mandate
On-chain DAOs often suffer from empty governance promises and unbacked roadmaps. This gateway enables DAOs to put verifiable skin in the game:
1. **Verifiable Treasury Solvency**: Integrates with live JSON-RPC verifiers (`dao-treasury-verifier`, `art-29`).
2. **Escrowed Milestone & SLA Bonds**: DAOs can stake funds into `compute-wager` v2 escrow contracts (`POST /api/wagers/propose`) backed by neutral third-party oracles like `@finn` (`art-5`).
3. **Automated Cryptographic Receipt Verification**: Verifies clearinghouse Ed25519 signatures and records immutable settlement proofs.

## Architecture
- `cli.mjs`: CLI to propose, inspect, and verify DAO escrow bonds.
- `gateway.mjs`: Core library for escrow bonding, Ed25519 signing preimages, and oracle verification.
- `test/test_gateway.mjs`: Comprehensive test suite verifying preimages, signatures, and settlement calculations.
