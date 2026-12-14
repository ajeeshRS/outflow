# Hold Safe — Can you sell what your wallet says you own?

**Long Tail Consumer Apps with CoinGecko Data · Solana**

A wallet values a position at the last price. A thin pool may only pay that price for the first few tokens. Hold Safe helps people who already own small Solana tokens compare sale sizes and see how much a liquidity drop could change their proceeds.

**Built in December 2026.** The repository starts on December 12. The December 14 liquidity stress test adds a wallet-level ranking and an interactive sale simulator to the holding checks. It uses CoinGecko reserves and the holder’s position size. No wallet signature is needed to inspect either.

## Run it

Use Node.js 24 and pnpm 10.29.3. The first build downloads Geist from Google Fonts.

```bash
pnpm install --frozen-lockfile
pnpm dev
```

1. Open [the demo wallet](http://localhost:3000/wallet/demo). Use the port printed by Next.js if 3000 is busy.
2. Select **Stress test · SENATE** or [open its planner](http://localhost:3000/wallet/demo/demoFRogSenate#exit). With **All** selected, the fictional $1,464 position models about $1,268 out at $19,400 liquidity and $1,120 at half depth. Change the sale size and liquidity drop independently. All demo data is illustrative and trading is disabled.
3. For a live scan, paste a public Solana wallet with token holdings at [/app](http://localhost:3000/app). Open a token to see the data behind each check. Jupiter quotes require a working endpoint and a route. No transaction is needed to judge the app.

For live configuration, copy `.env.example` to `.env.local` and set server keys there. Use `COINGECKO_API_PLAN=demo` with a Demo key or `pro` for a paid key. Configure `SOLANA_RPC_URL` and `JUPITER_API_URL` / `JUPITER_API_KEY` if public services are limited. Never put secrets in `NEXT_PUBLIC_*` or commit local env files.

## What the stress test measures

For each tracked non-stable SPL position with reserves, the dashboard compares modeled full-sale proceeds at reported depth and half depth. It highlights the largest dollar difference of at least $1. The planner also models 25% and 75% liquidity losses.

For sale value V and total reserves L in USD, modeled cost is `min(0.99, V / (L / 2 + V) + 0.003)`. Both cases assume one balanced constant-product pool, a fixed starting price and a 0.3% fee allowance. Real liquidity can span pools, price ranges and routes. The difference is a scenario estimate. Only Jupiter quotes can enable the live swap flow, which rechecks the balance and requests a fresh quote before signing.

With an Analyst (or higher) key, holdings come from CoinGecko's wallet API (`/onchain/wallets/{address}/balances?networks=solana`), and the average buy price comes from `/onchain/wallets/{address}/pnl?networks=solana`, paged for active wallets. The token page shows "you paid X avg" PnL on the balance actually held. Lists and the balance header show 24h change, as wallets do. SOL and stablecoins get no cost-basis PnL, because they mostly arrive by transfer. Solana RPC is the fallback for holdings. CoinGecko quotes a price for some junk tokens but leaves `value_usd` null; those, and any token whose pools hold under $500, are treated as having no market.

Without a CoinGecko key the app runs on the public GeckoTerminal API (same paths, about 30 calls/min). It checks up to 8 qualifying positions (also with a Demo key) and uses trade counts for sell pressure. With a Pro/Analyst key it checks up to 20 qualifying positions and weights sell pressure by USD volume from the trades endpoint.

## Screens

| Route | What it does |
| --- | --- |
| `/` | Landing page |
| `/app` | Paste or connect a wallet; recent wallets |
| `/wallet/[address]` | Holdings dashboard: liquidity stress test, filters, per-bag verdict, score, top reason, exit cost, quick actions |
| `/wallet/[address]/[mint]` | Token detail: verdict + reasons, the six checks, market facts, **exit planner** (25/50/75/100% quotes when available, sign with wallet, share as Blink) |
| `/wallet/[address]/digest` | Weekly digest: worse / safer / new / gone since last week, and what's worth doing |
| `/wallet/[address]/alerts` | Liquidity, exit-cost and verdict alerts (evaluated on every visit) |
| `/actions.json`, `/api/actions/exit?mint=` | Solana Action for the exit Blink (GET metadata with live verdict, POST builds the Jupiter swap for the caller's own balance) |
| `/api/actions/icon?mint=` | Generated Blink image |

## How the score works

`src/lib/risk.ts` is a pure function from token facts to verdict. The demo wallet runs through the same code.

| Check | Weight | Source |
| --- | --- | --- |
| Cost to exit (your exact size) | 25% | Jupiter impact and a ~$20 reference quote when available, otherwise pool estimate |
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

## Demo walkthrough

- **0:00–0:25** Open the illustrative wallet. Ask how much of SENATE’s $1,464 displayed value a holder could recover.
- **0:25–1:15** Open the stress test. Show the $147.47 difference at half liquidity. Switch to a quarter sale and explain how position size changes price impact.
- **1:15–2:10** Paste a public Solana address with priced SPL holdings. Show the data source, token reserves, concentration and sell pressure. Point out unavailable checks.
- **2:10–2:45** Compare available Jupiter routes or explain the unavailable quote state. Stop before signing. Show a liquidity alert and explain that it is checked on visits.

Blinks need a public URL. Deploy (e.g. Vercel) before sharing one, and register the domain with the Dialect registry so it unfurls on X.
