import "server-only";

/** Read-only wallet scan over JSON-RPC. Set SOLANA_RPC_URL (e.g. Helius) for production; the public endpoint is rate limited. */
const RPC = process.env.SOLANA_RPC_URL ?? "https://api.mainnet-beta.solana.com";

const TOKEN_PROGRAM = "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA";
const TOKEN_2022 = "TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb";

async function rpc<T>(method: string, params: unknown[]): Promise<T> {
  const res = await fetch(RPC, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
    signal: AbortSignal.timeout(15_000),
  });
  if (!res.ok) throw new Error(`Solana RPC ${method} failed with ${res.status}`);
  const json = (await res.json()) as { result?: T; error?: { message: string } };
  if (json.error) throw new Error(json.error.message);
  return json.result as T;
}

interface ParsedAccounts {
  value: Array<{
    account: { data: { parsed: { info: { mint: string; tokenAmount: { amount: string; decimals: number; uiAmount: number | null } } } } };
  }>;
}

export interface RawBalance {
  mint: string;
  amount: number;
  decimals: number;
}

/** One token's balance for one owner, in UI units. Native SOL keeps 0.01 back for fees and rent. */
export async function getTokenBalance(owner: string, mint: string): Promise<{ amount: number; decimals: number }> {
  if (mint === "So11111111111111111111111111111111111111112") {
    const { value } = await rpc<{ value: number }>("getBalance", [owner, { commitment: "confirmed" }]);
    return { amount: Math.max(0, value / 1e9 - 0.01), decimals: 9 };
  }
  const res = await rpc<ParsedAccounts>("getTokenAccountsByOwner", [owner, { mint }, { encoding: "jsonParsed", commitment: "confirmed" }]);
  let amount = 0;
  let decimals = 0;
  for (const acc of res.value) {
    const t = acc.account.data.parsed.info.tokenAmount;
    decimals = t.decimals;
    amount += t.uiAmount ?? Number(t.amount) / 10 ** t.decimals;
  }
  return { amount, decimals };
}

export async function getWalletBalances(owner: string): Promise<RawBalance[]> {
  const [classic, t22, lamports] = await Promise.all([
    rpc<ParsedAccounts>("getTokenAccountsByOwner", [owner, { programId: TOKEN_PROGRAM }, { encoding: "jsonParsed", commitment: "confirmed" }]),
    rpc<ParsedAccounts>("getTokenAccountsByOwner", [owner, { programId: TOKEN_2022 }, { encoding: "jsonParsed", commitment: "confirmed" }]).catch(() => ({ value: [] })),
    rpc<{ value: number }>("getBalance", [owner, { commitment: "confirmed" }]),
  ]);

  const byMint = new Map<string, RawBalance>();
  for (const acc of [...classic.value, ...t22.value]) {
    const info = acc.account.data.parsed.info;
    const ui = info.tokenAmount.uiAmount ?? Number(info.tokenAmount.amount) / 10 ** info.tokenAmount.decimals;
    if (!ui) continue;
    const prev = byMint.get(info.mint);
    byMint.set(info.mint, { mint: info.mint, decimals: info.tokenAmount.decimals, amount: (prev?.amount ?? 0) + ui });
  }

  const sol = lamports.value / 1e9;
  if (sol > 0) {
    const wsol = "So11111111111111111111111111111111111111112";
    const prev = byMint.get(wsol);
    byMint.set(wsol, { mint: wsol, decimals: 9, amount: (prev?.amount ?? 0) + sol });
  }
  return [...byMint.values()];
}

/** Dry-run a base64 transaction against mainnet before a wallet ever sees it. */
export async function simulate(txBase64: string): Promise<{ ok: true } | { ok: false; reason: string }> {
  const res = await rpc<{ value: { err: unknown; logs: string[] | null } }>("simulateTransaction", [
    txBase64,
    { encoding: "base64", sigVerify: false, replaceRecentBlockhash: true, commitment: "processed" },
  ]);
  const { err, logs } = res.value;
  if (!err) return { ok: true };
  const text = (logs ?? []).join("\n");
  if (/insufficient lamports|InsufficientFunds|0x1\b/i.test(text) || JSON.stringify(err).includes("InsufficientFundsForRent"))
    return { ok: false, reason: "Your wallet needs a little SOL (about 0.005) to pay network fees for this swap." };
  if (/slippage|0x1771/i.test(text)) return { ok: false, reason: "The price moved while we were preparing the swap. Try again." };
  return { ok: false, reason: "This swap would fail on-chain right now, so we didn't send it to your wallet. Try a smaller amount." };
}
