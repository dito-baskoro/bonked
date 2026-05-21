// QStash client + signature verification middleware. Section 9.4 of the plan.
import { Client, Receiver } from "@upstash/qstash";
import { env } from "./env";

let _client: Client | null = null;
let _receiver: Receiver | null = null;

export function qstash(): Client {
  if (_client) return _client;
  const token = env().QSTASH_TOKEN;
  if (!token) throw new Error("QSTASH_TOKEN not configured");
  _client = new Client({ token });
  return _client;
}

export function receiver(): Receiver {
  if (_receiver) return _receiver;
  const e = env();
  if (!e.QSTASH_CURRENT_SIGNING_KEY || !e.QSTASH_NEXT_SIGNING_KEY) {
    throw new Error("QStash signing keys not configured");
  }
  _receiver = new Receiver({
    currentSigningKey: e.QSTASH_CURRENT_SIGNING_KEY,
    nextSigningKey: e.QSTASH_NEXT_SIGNING_KEY,
  });
  return _receiver;
}

export async function verifyQStashRequest(req: Request, body: string): Promise<boolean> {
  const sig = req.headers.get("upstash-signature");
  if (!sig) return false;
  try {
    return await receiver().verify({ signature: sig, body });
  } catch {
    return false;
  }
}
