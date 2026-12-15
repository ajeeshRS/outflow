# Outflow

**Know what you can actually sell.**

[Open Outflow](https://outflow-gecko.vercel.app/) · [Try the demo wallet](https://outflow-gecko.vercel.app/wallet/demo) · [Stress-test a sale](https://outflow-gecko.vercel.app/wallet/demo/demoFRogSenate#exit) · [Run locally](#run-locally)

*Long Tail Consumer Apps with CoinGecko Data · Solana · December 2026*

A wallet shows how much your tokens are worth at the current price. For a thinly traded token, selling your entire balance can move that price. Outflow helps Solana holders answer two questions before they sign anything.

- **Which position would lose the most in sale proceeds if liquidity halved?**
- **How much would that change if I sold a quarter of my balance instead?**

Outflow uses CoinGecko Onchain prices and pool reserves to model both scenarios. For real wallets, it also requests separate Jupiter quotes for swaps to USDC.

## Try it in 60 seconds

1. Open the [demo wallet](https://outflow-gecko.vercel.app/wallet/demo) and select **Stress test · SENATE**. The demo uses fictional holdings, requires no connection and disables trading.
2. Select **All** and **−50%**. The wallet shows 2.4 million SENATE worth $1,464. At the same starting price, halving liquidity reduces modeled proceeds by **$147.47**.
3. Switch to **25%**. The difference falls to **$12.37** for that smaller sale. Try **−75%** to see how sensitive each sale is to a thinner pool.

| Share sold | Displayed value | Proceeds at $19,400 liquidity | Proceeds at $9,700 liquidity | Difference |
| --- | ---: | ---: | ---: | ---: |
| 100% | $1,464.00 | $1,267.63 | $1,120.16 | $147.47 |
| 50% | $732.00 | $678.44 | $633.81 | $44.63 |
| 25% | $366.00 | $351.59 | $339.22 | $12.37 |

Each row models one independent sale. The app rounds larger amounts to whole dollars. These examples use [demo inputs](src/lib/demo.ts) and the [same calculation](src/lib/risk.ts) as a real scan. They do not represent executed trades or guaranteed savings from splitting a sale.

## Check a real Solana wallet

[Paste a public address](https://outflow-gecko.vercel.app/app) with SPL token holdings. Scanning is read-only and requires no signature.

- **Find the most exposed holding.** Outflow compares full-sale proceeds at reported reserves and half reserves for each tracked token with liquidity data. It highlights the largest dollar drop of at least $1. Native SOL and stablecoins are excluded from this comparison.
- **Inspect the evidence.** Open a token to review liquidity, holder concentration, sell pressure, token controls, pool age and exit cost. Compare 25%, 50%, 75% and 100% sale sizes in **Prepare exit**.
- **Check back later.** Set a liquidity, exit-cost or verdict alert. Alerts run on visits. The [weekly digest](https://outflow-gecko.vercel.app/wallet/demo/digest) compares saved scans. History and alerts stay in the current browser.

### How CoinGecko drives the result

The [CoinGecko client](src/lib/coingecko.ts) reads Solana market data by mint. The [wallet scanner](src/lib/scan.ts) combines it with the amount held. All paths below are relative to `/onchain`.

| Endpoint | What Outflow uses it for |
| --- | --- |
| `/networks/solana/tokens/multi/{mints}` | `price_usd` values the position. `total_reserve_in_usd` supplies the starting depth for the stress test. |
| `/networks/solana/tokens/{mint}/info` | Mint and freeze authorities, holder concentration and available token flags inform the risk checks. |
| `/networks/solana/tokens/{mint}/pools` | Pool creation time and trading activity show market maturity and the share of sells by transaction count. |
| `/networks/solana/pools/{pool}/trades` | When available on a paid plan, recent trade sizes let Outflow measure sell pressure by USD volume. |
| `/wallets/{address}/balances` and `/wallets/{address}/pnl` | With eligible API access, Solana wallet balances, prices and reserves feed the scan. Average buy prices support unrealized PnL on tokens still held. |

### How the stress test works

For sale value `V` and total liquidity `L`, both in USD, Outflow approximates the market as one balanced constant-product pool.

```text
V        = token amount × price × fraction sold
cost     = min(0.99, V / (L / 2 + V) + 0.003)
proceeds = V × (1 − cost)
```

The [planner](src/components/app/liquidity-stress.tsx) runs the calculation twice, first at reported depth and then with 25%, 50% or 75% of liquidity removed. It holds the starting price fixed and includes a 0.3% fee allowance. Actual liquidity can span several pools, price ranges and routes. A model can return a value even when no swap route exists.

<details>
<summary>How the six checks produce a verdict</summary>

The [risk engine](src/lib/risk.ts) weights exit cost at 25%, liquidity at 20%, token controls, holder concentration and sell pressure at 15% each, and pool maturity at 10%. An unknown signal contributes 45 out of 100 for its weight.

For ordinary tokens, scores start in three bands. **Still safe** starts at 70, **Watch closely** at 45 and **Exit recommended** below 45. One failing check caps the verdict at Watch. Two failures, a honeypot flag, an active freeze authority on an unlisted token, exit cost of at least 25%, or liquidity below $8,000 force Exit.

The app assigns native SOL and recognized stablecoins the safe verdict by default. It does not measure stablecoin peg risk. Verdicts are screening labels, not guarantees.

</details>

### How Solana and Jupiter fit together

[Solana JSON-RPC](src/lib/solana.ts) reads native SOL, SPL Token and Token-2022 balances when the CoinGecko wallet endpoint is unavailable. The [exit planner](src/components/app/exit-planner.tsx) requests [Jupiter quotes](src/lib/jupiter.ts) for the selected token. The dashboard can estimate exit cost from reserves when quotes fail. An estimate cannot enable a swap.

For an optional live sale, the connected wallet must match the wallet being viewed. The [Solana Action](src/app/api/actions/exit/route.ts) reads the signing wallet’s current balance, requests a fresh quote and builds a USDC swap for approval. A shared Blink uses each recipient’s own balance. You can review the entire demo without signing or spending funds.

## Run locally

Use Node.js 24 and pnpm 10.29.3. The demo needs no API keys. The first build fetches Geist from Google Fonts.

```bash
git clone https://github.com/ajeeshRS/outflow.git
cd outflow
pnpm install --frozen-lockfile
pnpm dev
```

Open [localhost:3000/wallet/demo](http://localhost:3000/wallet/demo) or use the port printed by Next.js. Follow the SENATE walkthrough above to verify the installation.

### Optional live data configuration

Copy [`.env.example`](.env.example) to `.env.local`, edit the values and restart the dev server.

| Configuration | Coverage |
| --- | --- |
| No CoinGecko key | Public GeckoTerminal data and Solana RPC, up to 8 qualifying positions |
| `COINGECKO_API_KEY` with `COINGECKO_API_PLAN=demo` | CoinGecko Demo API and Solana RPC, up to 8 qualifying positions |
| `COINGECKO_API_KEY` with `COINGECKO_API_PLAN=pro` | Up to 20 qualifying positions, with wallet, PnL and trade data where the plan permits |
| `SOLANA_RPC_URL` | Server-side Solana RPC endpoint for balances and swap preparation |
| `JUPITER_API_URL` and `JUPITER_API_KEY` | Jupiter Swap API base URL and optional server key |

Keep credentials out of Git and `NEXT_PUBLIC_*`. The browser can read `NEXT_PUBLIC_SOLANA_RPC_URL`. Use a public endpoint there.

Scans prioritize the largest priced positions. They skip holdings under $1, tokens without a usable price and markets with known reserves below $500. Public endpoints can rate-limit requests. If a live scan is incomplete, check the skipped counts and retry later. The demo remains reproducible without upstream data.

Run `pnpm lint`, `pnpm exec tsc --noEmit` and `pnpm build` to check the project.

## Hackathon scope

The repository history begins on **December 12, 2026**, with wallet scanning, risk checks, Jupiter quotes, Solana Actions, alerts and the digest. The [December 14 change](https://github.com/ajeeshRS/outflow/commit/ca99903) added the wallet-level liquidity comparison, interactive stress test and demo trading restrictions. The project was [renamed from Hold Safe to Outflow](https://github.com/ajeeshRS/outflow/commit/6df9130) that day.

## Demo walkthrough

| Time | What to show |
| --- | --- |
| 0:00–0:25 | Open the demo wallet. Ask how much of the displayed $1,464 a SENATE holder could actually receive. |
| 0:25–1:15 | Halve liquidity, show the $147.47 difference, then switch to a quarter sale. Explain why the same pool affects different sale sizes differently. |
| 1:15–2:10 | Paste a public Solana address with priced SPL tokens. Open a token and trace the estimate back to CoinGecko reserves and the wallet balance. |
| 2:10–2:45 | Compare the model with an available Jupiter quote. If a route is unavailable, show the disabled sale control. Finish with a liquidity alert and the weekly digest. |
