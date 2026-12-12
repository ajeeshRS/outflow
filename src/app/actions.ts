"use server";

import { updateTag } from "next/cache";

/** Drop the cached scan for this wallet; the current route re-renders with fresh data. */
export async function rescanWallet(address: string) {
  updateTag(`wallet:${address}`);
}
