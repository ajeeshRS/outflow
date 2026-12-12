import { type ActionsJson, createActionHeaders } from "@solana/actions";

const headers = createActionHeaders();

/** Lets Blink clients map holdsafe URLs to our Action API. */
export function GET() {
  const payload: ActionsJson = {
    rules: [{ pathPattern: "/api/actions/**", apiPath: "/api/actions/**" }],
  };
  return Response.json(payload, { headers });
}

export const OPTIONS = GET;
