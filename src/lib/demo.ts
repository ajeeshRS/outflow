import type { ExitQuote, Snapshot, TokenFacts, TokenPnl } from "./types";

/**
 * Demo wallet. Three real Solana assets plus three made-up tokens, so the demo never
 * labels a real project as a rug. The made-up tokens are marked `demo` in their mint.
 */
const DAY = 86_400_000;

type DemoRow = { facts: Omit<TokenFacts, "decimals"> & { decimals?: number }; amount: number; exit?: Partial<ExitQuote>; pnl?: TokenPnl };

export function demoRows(now: number): DemoRow[] {
  const ago = (d: number) => new Date(now - d * DAY).toISOString();
  return [
    {
      amount: 18.4,
      facts: {
        mint: "So11111111111111111111111111111111111111112", symbol: "SOL", name: "Solana", kind: "native",
        image: "https://coin-images.coingecko.com/coins/images/4128/large/solana.png", priceUsd: 58.1, change24h: 2.1,
        liquidityUsd: 412_000_000, volume24hUsd: 980_000_000, marketCapUsd: 31_000_000_000, listed: true, gtScore: 100,
        topPool: null, poolCount: 20, sellShare: 0.49, sellShareBasis: "last 300 trades", holders: null,
        mintAuthority: false, freezeAuthority: false, honeypot: false, decimals: 9,
      },
      exit: { costPct: 0.05, source: "jupiter", route: ["Whirlpool"] },
    },
    {
      amount: 640,
      facts: {
        mint: "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v", symbol: "USDC", name: "USD Coin", kind: "stable",
        image: "https://coin-images.coingecko.com/coins/images/6319/large/usdc.png", priceUsd: 1, change24h: 0,
        liquidityUsd: 260_000_000, volume24hUsd: 1_200_000_000, marketCapUsd: 8_000_000_000, listed: true, gtScore: 100,
        topPool: null, poolCount: 20, sellShare: 0.5, sellShareBasis: "last 300 trades", holders: null,
        mintAuthority: true, freezeAuthority: true, honeypot: false, decimals: 6,
      },
      exit: { costPct: 0, source: "jupiter", route: [] },
    },
    {
      amount: 4200,
      pnl: { unrealizedUsd: 132, realizedUsd: 0, avgBuyPriceUsd: 0.168, costBasisUsd: 706, buys: 2 },
      facts: {
        mint: "JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN", symbol: "JUP", name: "Jupiter", kind: "token",
        image: "https://coin-images.coingecko.com/coins/images/34188/large/jup.png", priceUsd: 0.1995, change24h: 3.9,
        liquidityUsd: 3_025_000, volume24hUsd: 2_950_000, marketCapUsd: 662_000_000, listed: true, gtScore: 89.6,
        topPool: { address: "C8Gr6AUuq9hEdSYJzoEpNcdjpojPZwqG5MtQbeouNNwg", name: "JUP / SOL", dex: "meteora", createdAt: ago(998), reserveUsd: 1_364_000, buys24h: 709, sells24h: 540, buyers24h: 148, sellers24h: 111, change1h: 0.03 },
        poolCount: 20, sellShare: 0.46, sellShareBasis: "last 300 trades", holders: { count: 824_491, top10Pct: 64.7 },
        mintAuthority: false, freezeAuthority: false, honeypot: false, decimals: 6,
      },
      exit: { costPct: 0.12, source: "jupiter", route: ["Whirlpool", "Meteora DLMM"] },
    },
    {
      amount: 210_000_000,
      facts: {
        mint: "DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263", symbol: "BONK", name: "Bonk", kind: "token",
        image: "https://coin-images.coingecko.com/coins/images/28600/large/bonk.jpg", priceUsd: 0.00000192, change24h: -1.4,
        liquidityUsd: 1_299_000, volume24hUsd: 252_000, marketCapUsd: 168_700_000, listed: true, gtScore: 86,
        topPool: { address: "demoBonkPool", name: "Bonk / SOL", dex: "orca", createdAt: ago(1080), reserveUsd: 620_000, buys24h: 400, sells24h: 410, buyers24h: 120, sellers24h: 118, change1h: -0.2 },
        poolCount: 20, sellShare: 0.53, sellShareBasis: "last 300 trades", holders: { count: 980_000, top10Pct: 39 },
        mintAuthority: false, freezeAuthority: false, honeypot: false, decimals: 5,
      },
      exit: { costPct: 0.4, source: "jupiter", route: ["Whirlpool"] },
    },
    {
      amount: 1_850_000,
      pnl: { unrealizedUsd: 405, realizedUsd: 0, avgBuyPriceUsd: 0.00096, costBasisUsd: 1776, buys: 3 },
      facts: {
        mint: "demoPixWhaLe", symbol: "PWHL", name: "Pixel Whale (demo)", kind: "token", image: null,
        priceUsd: 0.00118, change24h: -6.2, liquidityUsd: 214_000, volume24hUsd: 96_000, marketCapUsd: 3_100_000, listed: false, gtScore: 61,
        topPool: { address: "demoPwhlPool", name: "PWHL / SOL", dex: "raydium-cp", createdAt: ago(23), reserveUsd: 214_000, buys24h: 210, sells24h: 260, buyers24h: 90, sellers24h: 101, change1h: -0.9 },
        poolCount: 2, sellShare: 0.56, sellShareBasis: "last 300 trades", holders: { count: 4_120, top10Pct: 33 },
        mintAuthority: true, freezeAuthority: false, honeypot: false, decimals: 6,
      },
    },
    {
      amount: 9_800_000,
      pnl: { unrealizedUsd: 108, realizedUsd: 0, avgBuyPriceUsd: 0.00003, costBasisUsd: 294, buys: 1 },
      facts: {
        mint: "demoGRoRpump", symbol: "GRORP", name: "Grorp (demo)", kind: "token", image: null,
        priceUsd: 0.000041, change24h: 12.4, liquidityUsd: 31_000, volume24hUsd: 210_000, marketCapUsd: 41_000, listed: false, gtScore: 38,
        topPool: { address: "demoGrorpCurve", name: "GRORP / SOL", dex: "pump-fun", createdAt: ago(2), reserveUsd: 31_000, buys24h: 1_900, sells24h: 1_610, buyers24h: 640, sellers24h: 590, change1h: 4.2 },
        poolCount: 1, sellShare: 0.58, sellShareBasis: "last 300 trades", holders: { count: 690, top10Pct: 47 },
        mintAuthority: false, freezeAuthority: false, honeypot: false, decimals: 6,
      },
    },
    {
      amount: 2_400_000,
      pnl: { unrealizedUsd: -2_376, realizedUsd: 0, avgBuyPriceUsd: 0.00160, costBasisUsd: 3_840, buys: 4 },
      facts: {
        mint: "demoFRogSenate", symbol: "SENATE", name: "Frog Senate (demo)", kind: "token", image: null,
        priceUsd: 0.00061, change24h: -34.2, liquidityUsd: 19_400, volume24hUsd: 88_000, marketCapUsd: 610_000, listed: false, gtScore: 22,
        topPool: { address: "demoSenatePool", name: "SENATE / SOL", dex: "raydium", createdAt: ago(41), reserveUsd: 19_400, buys24h: 96, sells24h: 388, buyers24h: 40, sellers24h: 212, change1h: -7.5 },
        poolCount: 1, sellShare: 0.74, sellShareBasis: "last 300 trades", holders: { count: 2_310, top10Pct: 58 },
        mintAuthority: false, freezeAuthority: false, honeypot: false, decimals: 6,
      },
    },
  ];
}

export function demoPrevious(now: number): Snapshot {
  return {
    takenAt: new Date(now - 7 * DAY).toISOString(),
    totalUsd: 7_770,
    entries: [
      { mint: "So11111111111111111111111111111111111111112", symbol: "SOL", score: 98, verdict: "safe", valueUsd: 1_010, liquidityUsd: 400_000_000, exitCostPct: 0.05 },
      { mint: "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v", symbol: "USDC", score: 100, verdict: "safe", valueUsd: 640, liquidityUsd: 260_000_000, exitCostPct: 0 },
      { mint: "JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN", symbol: "JUP", score: 80, verdict: "safe", valueUsd: 790, liquidityUsd: 2_700_000, exitCostPct: 0.15 },
      { mint: "DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263", symbol: "BONK", score: 84, verdict: "safe", valueUsd: 420, liquidityUsd: 1_350_000, exitCostPct: 0.4 },
      { mint: "demoPixWhaLe", symbol: "PWHL", score: 66, verdict: "watch", valueUsd: 2_580, liquidityUsd: 260_000, exitCostPct: 1.1 },
      { mint: "demoFRogSenate", symbol: "SENATE", score: 58, verdict: "watch", valueUsd: 2_330, liquidityUsd: 142_000, exitCostPct: 1.9 },
    ],
  };
}

export const DEMO_ADDRESS = "demo";
