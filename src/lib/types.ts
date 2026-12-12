export type Verdict = "safe" | "watch" | "exit";
export type SignalStatus = "good" | "warn" | "bad" | "unknown";
export type SignalKey = "exitCost" | "liquidity" | "authorities" | "holders" | "sellPressure" | "maturity";

/** Everything we know about one token, normalised from CoinGecko + Jupiter. Amount-specific fields live on `position`. */
export interface TokenFacts {
  mint: string;
  symbol: string;
  name: string;
  image: string | null;
  decimals: number;
  priceUsd: number | null;
  change24h: number | null;
  liquidityUsd: number | null;
  volume24hUsd: number | null;
  marketCapUsd: number | null;
  /** Listed on CoinGecko proper (has a coin id) */
  listed: boolean;
  gtScore: number | null;
  topPool: PoolFacts | null;
  poolCount: number;
  /** Share of trading volume that was sells, 0–1, and where that number came from */
  sellShare: number | null;
  sellShareBasis: string | null;
  holders: { count: number | null; top10Pct: number | null } | null;
  mintAuthority: boolean | null;
  freezeAuthority: boolean | null;
  honeypot: boolean | null;
  /** Stablecoins and wrapped SOL get issuer-control exemptions */
  kind: "native" | "stable" | "token";
}

export interface PoolFacts {
  address: string;
  name: string;
  dex: string;
  createdAt: string | null;
  reserveUsd: number | null;
  buys24h: number | null;
  sells24h: number | null;
  buyers24h: number | null;
  sellers24h: number | null;
  change1h: number | null;
}

export interface ExitQuote {
  /** % of value lost selling the full position right now */
  costPct: number | null;
  receiveUsd: number | null;
  route: string[];
  source: "jupiter" | "estimate" | "none";
}

export interface Signal {
  key: SignalKey;
  label: string;
  score: number | null;
  status: SignalStatus;
  headline: string;
  detail: string;
  value: string;
  source: string;
}

/**
 * Paper PnL on what the wallet actually holds. The average buy price comes from CoinGecko's wallet
 * PnL endpoint; the amount is the real balance. (CoinGecko's own unrealized figure assumes you hold
 * bought minus sold, which is wrong once tokens leave by transfer.) Context only; never scored.
 */
export interface TokenPnl {
  unrealizedUsd: number | null;
  realizedUsd: number | null;
  avgBuyPriceUsd: number | null;
  /** avgBuyPrice × amount held now */
  costBasisUsd: number | null;
  buys: number | null;
}

export interface Holding {
  facts: TokenFacts;
  amount: number;
  valueUsd: number;
  pnl?: TokenPnl | null;
  exit: ExitQuote;
  signals: Signal[];
  score: number;
  verdict: Verdict;
  reasons: string[];
}

export interface WalletScan {
  address: string;
  scannedAt: string;
  isDemo: boolean;
  totalUsd: number;
  holdings: Holding[];
  /** Balances we didn't score: dust, unpriced airdrops, or past the deep-check limit */
  skipped: { dust: number; unpriced: number; overLimit: number };
  dataSource: "coingecko-pro" | "coingecko-demo" | "geckoterminal-public" | "demo";
  /** Where balances came from: CoinGecko's wallet API, or Solana RPC as the fallback */
  holdingsSource: "coingecko-wallet" | "rpc" | "demo";
  /** Wallet-level PnL across the scored bags, when the plan includes it */
  unrealizedPnlUsd: number | null;
  /** Seeded history for the demo wallet's weekly digest */
  previous?: Snapshot;
}

export interface SnapshotEntry {
  mint: string;
  symbol: string;
  score: number;
  verdict: Verdict;
  valueUsd: number;
  liquidityUsd: number | null;
  exitCostPct: number | null;
}

export interface Snapshot {
  takenAt: string;
  totalUsd: number;
  entries: SnapshotEntry[];
}
