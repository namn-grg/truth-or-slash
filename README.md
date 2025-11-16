# Truth or Slash

Truth or Slash is a Kusama-native dare market where creators post dares, believers back success, doubters bet against them, and an oracle finalizes the outcome. Winners split the pooled stake directly from an ink! smart contract, while the frontend showcases each dare as a visual "card" with live odds and countdowns.

## Stack
- **Smart contracts**: Rust + ink! (cargo-contract) targeting Paseo (Polkadot community testnet).
- **Frontend**: Next.js + TypeScript with Tailwind CSS and Polkadot wallet integration (PAPI / @polkadot/api-contract).

## Current State
- 📋 Detailed product + technical spec lives in `note`.
- 🧱 `contracts/dare-market` ships the full Dare model, settlement logic, and ink! unit tests (`cargo test`).
- 🖥️ `frontend/` is a Next.js 16 + Tailwind 4 app (wallet store, dare cards, staking modals, create form) runnable via `npm run dev`.
- 🔌 Wallet connect button plus `useDareContract`/`useDares` hooks dynamically load the Polkadot extension + ApiPromise, falling back to mock data until a deployed contract is available.

## Immediate Roadmap
1. Swap mock dare grid with real on-chain reads (convert contract output to UI model, handle pagination/state refresh).
2. Wire the staking modal + create form to actual transactions (value conversion, submission feedback, error states).
3. Add "My Positions" filtering + generative art/canvas layers for each card.

## Commands

```bash
# smart contracts
cargo test                          # run ink! unit tests
# build bundle for deployment
cargo contract build --manifest-path contracts/dare-market/Cargo.toml

# upload to Paseo with contracts UI (https://contracts-ui.substrate.io)

# frontend
cd frontend
npm run dev                         # local dev server
npm run lint                        # ESLint
npm run build                       # production build (Turbopack)
```

## Deploying to Paseo
1. Build the ink! bundle: `cargo contract build --manifest-path contracts/dare-market/Cargo.toml`.
2. Visit the Substrate contracts UI, switch RPC to Paseo (`wss://paseo.rpc.amforc.com`), upload the generated `.contract` file, and instantiate with your oracle account.
3. Note the instantiated address and export the metadata JSON (same file you uploaded).
4. Fund oracle + test accounts from the Paseo faucet (https://paseo-faucet.parity.io) so they can create dares and stake.
5. In `frontend/.env.local`, set:
   - `NEXT_PUBLIC_PASEO_WS=wss://paseo.rpc.amforc.com`
   - `NEXT_PUBLIC_CONTRACT_ADDRESS=<your deployed address>`
   - `NEXT_PUBLIC_CONTRACT_METADATA=/contracts/dare-market.json` (or another hosted path)
6. Copy the metadata JSON to `frontend/public/contracts/dare-market.json` (or update the env variable to point to a hosted copy), then run `npm run dev` to see live contract data.

This README stays concise but will be refreshed as each milestone lands.
