import { quoteExit } from "@/lib/jupiter";
import { isSolanaAddress } from "@/lib/utils";

/** Live exit quote for a given size, used by the exit planner. GET /api/quote?mint=&amount=&decimals=&valueUsd= */
export async function GET(req: Request) {
  const url = new URL(req.url);
  const mint = url.searchParams.get("mint") ?? "";
  const amount = Number(url.searchParams.get("amount"));
  const decimals = Number(url.searchParams.get("decimals"));
  const valueUsd = Number(url.searchParams.get("valueUsd"));
  if (!isSolanaAddress(mint) || !(amount > 0) || !Number.isInteger(decimals)) {
    return Response.json({ error: "mint, amount and decimals are required" }, { status: 400 });
  }
  const exit = await quoteExit(mint, amount, decimals, valueUsd);
  if (!exit) return Response.json({ error: "No route found for this size right now." }, { status: 404 });
  return Response.json(exit);
}
