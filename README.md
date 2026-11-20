# 棋境 · Chess Realm

A chess game built on the same pattern as Meadow Farm: a real-time five-stage daily challenge, standard and NFT gear, a CRN token, an asset market, MetaMask on Ethereum Sepolia, and Chinese / English.

## Run

Windows: double-click `Start-Windows.cmd`. macOS: open `Start-macOS.command`.
Or: `npm ci && npm start`, then open http://127.0.0.1:4390/ (Node.js 22.13+).

## Play

- **Sparring** (any strength, no clock): win to earn coins, XP and stars. Coins buy standard gear.
- **Gear**: coach hints, rewind (undo), vision overlay, treasury (+coins), academy (+XP), plus piece sets, boards and a crown. Standard gear gives 60% / 75% / 90% of the matching NFT.
- **Five daily stages** (5 / 7 / 9 / 11 / 15 min, 24 / 32 / 44 / 60 / 80 CRN). Each needs stage gear, a win and its goals. Claiming a reward needs a new round for the next stage. Stages reset at 00:00 Beijing time.
- **Market**: issue, listings, my NFTs, favorites, activity. Local demo players A and B can trade with each other.
- Keys: `F` flip, `H` hint, `U` undo. Drag or click to move.

## MetaMask

Click the wallet button, connect MetaMask, and approve Ethereum Sepolia. Until the contracts are deployed, the wallet address gets its own local save and ledger. After deploying, CRN, NFTs, the market and stage rewards run on-chain; rewards need the server to replay every move first.

Deploy your own test contracts (throwaway wallet with Sepolia ETH only):

```
# .env
CHESS_DEPLOYER_KEY=0x...
npm run deploy
npm start
```

The deploy script compiles the contracts, creates the reward-verifier key in `.env`, writes the addresses into `app/dist/chain-config.mjs` and rebuilds `dist/server/index.js`.

## Deploy to Cloudflare Workers

The Worker serves the game and its replay/RPC endpoints from one origin. Deploy the contracts first so the generated Worker bundle contains their Sepolia addresses. A Cloudflare account is required; the free `workers.dev` subdomain is enabled by `wrangler.toml`.

1. Install dependencies with `npm ci`.
2. Put a throwaway Sepolia-only wallet's private key in the ignored local `.env` as `CHESS_DEPLOYER_KEY=0x...`, then run `npm run deploy`. Keep the generated `CHESS_REWARD_SIGNER_KEY` in `.env`; do not commit or share either key.
3. Authenticate Wrangler and publish the Worker:

   ```
   npx wrangler@4 login
   npx wrangler@4 deploy
   ```

4. Copy the reward verifier key from `.env` when Wrangler prompts, and configure it as a Worker secret:

   ```
   npx wrangler@4 secret put CHESS_REWARD_SIGNER_KEY
   ```

Wrangler prints the public `https://<worker-name>.<account-subdomain>.workers.dev` link after deployment. Check `<link>/api/health` for `"deployed":true` and `"signerConfigured":true`. Never upload `CHESS_DEPLOYER_KEY` to Cloudflare.

## Layout

- `app/dist/` frontend: `chess.mjs` (rules and AI), `rules.mjs` (state, gear, rounds, market), `daily-challenge.mjs`, `village.mjs` (career), `game.js` (UI), `chain-wallet.mjs`, `i18n.mjs` + `translations.mjs`.
- `app/backend/` request handler, move-by-move reward replay (`replay.mjs`), signatures, RPC proxy.
- `contracts/ChessRealm.sol` CRN token, NFTs, market, capped signed stage rewards.
- `dist/server/index.js` built server (`npm run build` to regenerate).

## Test

`npm test` (compiles contracts, then runs rules, engine, translation, replay and contract tests).

Test network only. Never use a wallet that holds real funds.
