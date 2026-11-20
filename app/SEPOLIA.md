# Sepolia notes

- Chain: Ethereum Sepolia (11155111). The wallet module asks MetaMask to switch or add it.
- `ChessRealm` is the game, ERC-721 asset and market contract; `ChessCRN` is the token (18 decimals). Only the game contract can issue or spend CRN.
- Faucet: 200 CRN once per wallet. 22 NFT model prices come from the public catalog in `app/dist/rules.mjs` and are fixed at deployment.
- Rewards: the client sends its move trace to `/api/replay`; the server replays every action (including the deterministic opponent), then signs an EIP-712 voucher bound to wallet, chain, day, stage, attempt and round. The contract checks the signature, the stage order and the attempt window, and caps each stage payout.
- Reads go through `/api/rpc`, which only forwards approved read calls for the two contracts. Set `CHESS_RPC_URL` for a dedicated provider; it never reaches the browser.
- The verifier key (`CHESS_REWARD_SIGNER_KEY`) stays server-side. This is a public test verifier, not an anti-cheat system for real value.
