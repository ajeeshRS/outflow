# Hold Safe: Solana holding companion

**Track:** Long Tail Consumer Apps with CoinGecko Data

Hold Safe scores every token a Solana wallet already holds, using live CoinGecko Onchain data, and says in plain words whether each bag is **Still safe**, **Watch closely**, or **Exit recommended**. Risky bags come with a one-tap exit: a live Jupiter quote priced for your exact balance, signable in-app or shareable as a Solana Blink.

## Run it

```bash
pnpm install
cp .env.example .env.local   # optional: add COINGECKO_API_KEY, SOLANA_RPC_URL
pnpm dev
```

Open http://localhost:3000. Use **Try the demo wallet** (`/wallet/demo`) for a guaranteed mix of verdicts, or paste any public wallet.

With an Analyst (or higher) key, holdings come from CoinGecko's wallet API (`/onchain/wallets/{address}/balances?networks=solana`), and the average buy price comes from `/onchain/wallets/{address}/pnl?networks=solana`, paged for active wallets. The token page shows "you paid X avg" PnL on the balance actually held. Lists and the balance header show 24h change, as wallets do. SOL and stablecoins get no cost-basis PnL, because they mostly arrive by transfer. Solana RPC is the fallback for holdings. CoinGecko quotes a price for some junk tokens but leaves `value_usd` null; those, and any token whose pools hold under $500, are treated as having no market.

Without a CoinGecko key the app runs on the public GeckoTerminal API (same paths, about 30 calls/min). It checks the 8 largest bags and uses trade counts for sell pressure. With a Pro/Analyst key it checks 20 bags and weights sell pressure by USD volume from the trades endpoint.

## Screens

| Route | What it does |
| --- | --- |
| `/` | Landing page |
| `/app` | Paste or connect a wallet; recent wallets |
| `/wallet/[address]` | Holdings dashboard: value split by verdict, filters, per-bag verdict, score, top reason, exit cost, quick actions |
| `/wallet/[address]/[mint]` | Token detail: verdict + reasons, the six checks, market facts, **exit planner** (25/50/75/100% priced live, sign with wallet, share as Blink) |
| `/wallet/[address]/digest` | Weekly digest: worse / safer / new / gone since last week, and what's worth doing |
| `/wallet/[address]/alerts` | Liquidity, exit-cost and verdict alerts (evaluated on every visit) |
| `/actions.json`, `/api/actions/exit?mint=` | Solana Action for the exit Blink (GET metadata with live verdict, POST builds the Jupiter swap for the caller's own balance) |
| `/api/actions/icon?mint=` | Generated Blink image |

## How the score works

`src/lib/risk.ts` is a pure function from token facts to verdict. The demo wallet runs through the same code.

| Check | Weight | Source |
| --- | --- | --- |
| Cost to exit (your exact size) | 25% | Jupiter quote, measured against a ~$20 reference quote |
| Liquidity | 20% | `/onchain/networks/solana/tokens/multi/{addresses}` → `total_reserve_in_usd` |
| Token controls (mint/freeze, honeypot) | 15% | `/onchain/networks/solana/tokens/{address}/info` |
| Holder spread (top 10 %) | 15% | `/onchain/networks/solana/tokens/{address}/info` |
| Sell pressure | 15% | `/onchain/networks/solana/pools/{pool}/trades` (paid) or pool tx counts |
| Pool age / bonding curve | 10% | `/onchain/networks/solana/tokens/{address}/pools` |

Unknown signals count as caution (45). Hard rules then apply: any failing check caps the verdict at Watch. Two failing checks, a freeze authority on a token not listed on CoinGecko (listed ones get Watch), a honeypot flag, an exit cost of 25% or more, or under $8K of liquidity each force Exit. Stablecoins and SOL are exempt from issuer-control rules.

## Architecture

- Next.js 16 App Router with Cache Components. `scanWallet` is a `"use cache"` function tagged `wallet:{address}`. **Check again** calls a Server Action that runs `updateTag`.
- CoinGecko responses are cached per path (token info for hours; prices, pools and trades for minutes). Rate-limit failures throw inside the cache scope, so they're never stored.
- Each deep check has an 18s budget. A token that runs out of time gets a market-only check instead of stalling the page.
- Wallet scanning is read-only JSON-RPC. Degen marks, alerts and scan history (used by the digest) stay in `localStorage`.
- Design tokens are in `src/app/globals.css` (`@theme`). The look follows a white reference-library style: one grotesk (Geist), near-black ink, flat gray cards with large radii, and black pill buttons. The chrome has no colour of its own. Colour comes from token logos and the three verdicts: green means safe, amber means watch, red means exit.

## 3-minute demo script

1. Paste a real wallet with mixed bags (or open `/wallet/demo`).
2. Show the split bar and verdicts, then filter to **Exit**.
3. Open the riskiest bag, read the reasons and the six checks, then go to **Prepare exit**: the four sizes are priced live, and splitting the exit shows the saving. Click **Copy Blink link**.
4. Open **Weekly digest**: what got worse, what's new, and what's worth doing.

Blinks need a public URL. Deploy (e.g. Vercel) before sharing one, and register the domain with the Dialect registry so it unfurls on X.
