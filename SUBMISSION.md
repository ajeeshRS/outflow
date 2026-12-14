# Hold Safe · Long Tail Track

## Submission fields

**Link to Your Submission**

https://hold-safe.vercel.app — deploy the updated version before recording.

**Tweet Link**

Pending publication. Draft below.

**Public GitHub repository**

https://github.com/ajeeshRS/hold-safe — currently private. Verify anonymous access before submitting.

**Demo video**

Pending recording. Use the [2 minute 45 second walkthrough](README.md#demo-walkthrough) and check playback while signed out.

**Project name and one-line pitch**

Hold Safe shows Solana holders how much they could get for thinly traded tokens today and what they could lose if liquidity dries up.

**What role does CoinGecko API play in your project?**

CoinGecko gives us the two numbers behind the stress test. We multiply token price by the holder’s balance, then compare that position with reported pool reserves. We rank holdings by how much less a full sale could return if liquidity halved. Holders can change the sale size and test three liquidity drops. Pool age, trading activity, holder concentration and token controls help explain why a position deserves a closer look. Jupiter supplies a separate quote when a route exists.

**How does your project use Solana?**

Paste a public Solana address to scan holdings without signing. We use CoinGecko wallet data where available and Solana JSON-RPC for native SOL, SPL and Token-2022 balances. For a sale, a Solana Action reads the signer’s current balance, requests a fresh Jupiter swap to USDC and returns a transaction for wallet approval. A shared Blink uses each recipient’s own balance.

**Team members’ X handles**

[Insert confirmed handles]

**Any feedback on building with CoinGecko API?**

Getting balances, prices and reserves together made it possible to rank a wallet before fetching detailed pool data. We had to handle tokens with a price but no USD holding value. A reason code for missing valuations and a timestamp for reserve freshness would help us explain coverage to users.

**Anything Else?**

Try the demo wallet and open SENATE. Its fictional $1,464 position models about $1,268 in proceeds. Remove half the liquidity and the same sale returns about $1,120 in the model. Change the sale size to see the difference. The demo is read-only. Paste a real address to inspect onchain data and available quotes.

## X draft

Your Solana wallet shows $1,464. Could you actually sell that much?

In Hold Safe’s demo, a full sale models $1,268 out. Halve liquidity and it falls to $1,120.

Stress-test your own tokens with CoinGecko data and compare Jupiter quotes.

https://hold-safe.vercel.app

## Before sending

- Enter Hold Safe only in Long Tail under the supplied one-project, one-track rule.
- Confirm each member’s eligibility under Superteam Earn and [CoinGecko’s regional rules](https://support.coingecko.com/hc/en-us/articles/51759637961881-Excluded-Countries-List).
- Review history for secrets before making the repository public. Verify live data and all four links signed out.
