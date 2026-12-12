import { type ActionGetResponse, type ActionPostRequest, type ActionPostResponse, createActionHeaders } from "@solana/actions";
import { getQuote, getSwapTransaction, toBaseUnits, USDC_MINT } from "@/lib/jupiter";
import { VERDICT_COPY } from "@/lib/risk";
import { getTokenBalance, simulate } from "@/lib/solana";
import { getTokenVerdict } from "@/lib/token-verdict";
import { formatPct, isSolanaAddress } from "@/lib/utils";

/**
 * Solana Action: "Exit {token} safely".
 * GET  → Blink metadata, with Hold Safe's current verdict in the description.
 * POST → an unsigned Jupiter swap (token → USDC) for a % of the caller's own balance.
 */
const headers = createActionHeaders({ chainId: "mainnet", actionVersion: "2.4" });

function error(message: string, status = 400) {
  return Response.json({ message }, { status, headers });
}

export async function OPTIONS() {
  return new Response(null, { headers });
}

export async function GET(req: Request) {
  const url = new URL(req.url);
  const mint = url.searchParams.get("mint") ?? "";
  if (!isSolanaAddress(mint)) return error("Add ?mint=<token address> to this URL.");
  if (mint === USDC_MINT) return error("USDC is what we exit into. Pick another token.");

  const h = await getTokenVerdict(mint);
  const symbol = h?.facts.symbol ?? "this token";
  // Reasons phrased for "your bag" don't fit a public link; describe the token instead.
  const reasons = h ? (h.verdict === "safe" ? h.signals.filter((s) => s.status === "good" && s.key !== "exitCost").slice(0, 2) : h.signals.filter((s) => s.status !== "good" && s.key !== "exitCost").slice(0, 2)).map((s) => s.headline) : [];
  const verdictLine = h
    ? `Hold Safe rates ${symbol} "${VERDICT_COPY[h.verdict].label}"${reasons.length ? `: ${reasons.join("; ")}` : ""}.`
    : `Sell ${symbol} for USDC.`;
  const base = `/api/actions/exit?mint=${mint}`;

  const payload: ActionGetResponse = {
    type: "action",
    icon: new URL(`/api/actions/icon?mint=${mint}`, url.origin).toString(),
    title: `Exit ${symbol} safely`,
    description: `${verdictLine} Swaps go through Jupiter to USDC with 1% max slippage. You'll see the exact amount in your wallet before you sign.`,
    label: "Sell",
    links: {
      actions: [
        { type: "transaction", label: "Sell 25%", href: `${base}&pct=25` },
        { type: "transaction", label: "Sell 50%", href: `${base}&pct=50` },
        { type: "transaction", label: "Sell all", href: `${base}&pct=100` },
        {
          type: "transaction",
          label: "Sell",
          href: `${base}&pct={pct}`,
          parameters: [{ name: "pct", label: "Custom % to sell", type: "number", min: 1, max: 100, required: true }],
        },
      ],
    },
  };
  return Response.json(payload, { headers });
}

export async function POST(req: Request) {
  const url = new URL(req.url);
  const mint = url.searchParams.get("mint") ?? "";
  const pct = Number(url.searchParams.get("pct"));
  if (!isSolanaAddress(mint)) return error("Missing or invalid token mint.");
  if (!(pct > 0 && pct <= 100)) return error("Choose a percentage between 1 and 100.");

  let body: ActionPostRequest;
  try {
    body = (await req.json()) as ActionPostRequest;
  } catch {
    return error("Send JSON with your wallet address in `account`.");
  }
  if (!body?.account || !isSolanaAddress(body.account)) return error("Invalid wallet address in `account`.");

  try {
    const { amount, decimals } = await getTokenBalance(body.account, mint);
    if (!(amount > 0)) return error("This wallet doesn't hold any of this token.", 422);
    const sell = amount * (pct / 100);
    const quote = await getQuote(mint, toBaseUnits(sell, decimals));
    if (!quote) return error("Jupiter couldn't find a route for this sale right now. Try a smaller amount.", 422);
    const transaction = await getSwapTransaction(quote, body.account);
    // Wallets flag transactions that fail simulation; catch that here and explain it instead.
    const sim = await simulate(transaction).catch(() => ({ ok: true }) as const);
    if (!sim.ok) return error(sim.reason, 422);
    const usd = Number(quote.outAmount) / 1e6;
    const impact = Number(quote.priceImpactPct) * 100;
    const payload: ActionPostResponse = {
      type: "transaction",
      transaction,
      message: `Selling ${pct}% for about $${usd.toFixed(2)} USDC (price impact ${formatPct(impact, impact < 1 ? 2 : 1)}).`,
    };
    return Response.json(payload, { headers });
  } catch (e) {
    return error((e as Error).message || "Couldn't build the swap.", 500);
  }
}
