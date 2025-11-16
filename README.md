# Truth or Slash

Truth or Slash is a Kusama-native dare market where creators post dares, believers back success, doubters bet against them, and an oracle finalizes the outcome. Winners split the pooled stake directly from an ink! smart contract, while the frontend showcases each dare as a visual "card" with live odds and countdowns.

## Stack
- **Smart contracts**: Rust + ink! (cargo-contract) targeting Shibuya/Shiden parachains.
- **Frontend**: Next.js + TypeScript with Tailwind CSS and Polkadot wallet integration (PAPI / @polkadot/api-contract).

## Current State
- 📋 Detailed product + technical spec lives in `note`.
- 🧱 `contracts/dare-market` now includes the full Dare model, events, and error types written in ink!.
- ⚖️ Oracle settlement + `claim_reward` logic are implemented with ink! unit tests covering payout math, double-claim prevention, and pass via `cargo test`.
- 🧪 Core staking entrypoints (`create_dare`, `join_believer`, `join_doubter`) remain tested and ready for frontend wiring.

## Immediate Roadmap
1. Bootstrap Next.js/Tailwind frontend with wallet connection + contract bindings.
2. Render dare cards, creation form, and staking modals backed by the ink! contract.
3. Layer on the odds visualization + countdown polish.

This README stays concise but will be refreshed as each milestone lands.
