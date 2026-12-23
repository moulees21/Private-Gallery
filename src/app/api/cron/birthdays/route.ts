import { createClient } from "@supabase/supabase-js";
import { createHash, createPrivateKey, sign, timingSafeEqual } from "node:crypto";
import type { NextRequest } from "next/server";
import { getPublicSupabaseEnv } from "@/lib/env";

/** Only real push services, so a saved subscription cannot point the server elsewhere. */
const PUSH_HOSTS = ["fcm.googleapis.com", "updates.push.services.mozilla.com", ".push.apple.com", ".notify.windows.com"];

function isPushService(endpoint: string) {
  try {
    const url = new URL(endpoint);
    return url.protocol === "https:" && PUSH_HOSTS.some((h) => (h.startsWith(".") ? url.hostname.endsWith(h) : url.hostname === h));
  } catch {
    return false;
  }
}

/** The signed token that proves to the push service who is sending (VAPID). */
function vapidHeader(endpoint: string, publicKey: string, privateKey: string) {
  const point = Buffer.from(publicKey, "base64url");
  const key = createPrivateKey({
    format: "jwk",
    key: { kty: "EC", crv: "P-256", d: privateKey, x: point.subarray(1, 33).toString("base64url"), y: point.subarray(33).toString("base64url") },
  });
  const part = (value: object) => Buffer.from(JSON.stringify(value)).toString("base64url");
  const unsigned = `${part({ typ: "JWT", alg: "ES256" })}.${part({
    aud: new URL(endpoint).origin,
    exp: Math.floor(Date.now() / 1000) + 12 * 3600,
    // Contact address for the push service: your site, set automatically by Vercel.
    sub: `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL ?? "private-gallery.vercel.app"}`,
  })}`;
  const signature = sign("sha256", Buffer.from(unsigned), { key, dsaEncoding: "ieee-p1363" }).toString("base64url");
  return `vapid t=${unsigned}.${signature}, k=${publicKey}`;
}

const digest = (value: string) => createHash("sha256").update(value).digest();

/** Called once a day by Vercel Cron (see vercel.json). */
export async function GET(request: NextRequest) {
  const secret = process.env.CRON_SECRET;
  const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  const privateKey = process.env.VAPID_PRIVATE_KEY;
  const { url, anonKey } = getPublicSupabaseEnv();

  if (!secret || !timingSafeEqual(digest(request.headers.get("authorization") ?? ""), digest(`Bearer ${secret}`))) {
    return new Response("Unauthorized", { status: 401 });
  }
  if (!publicKey || !privateKey) return new Response("VAPID keys are missing", { status: 500 });

  const supabase = createClient(url, anonKey, { auth: { persistSession: false } });
  const { data, error } = await supabase.rpc("birthday_targets", { p_secret: secret });
  if (error) return new Response("Database is not set up for notifications", { status: 500 });

  const subscriptions = (data as { subscription: { endpoint?: string } }[])
    .map((row) => row.subscription?.endpoint ?? "")
    .filter(isPushService);
  const results = await Promise.allSettled(
    subscriptions.map((endpoint) =>
      fetch(endpoint, {
        method: "POST",
        headers: { Authorization: vapidHeader(endpoint, publicKey, privateKey), TTL: "86400", Urgency: "normal", "Content-Length": "0" },
      }),
    ),
  );
  const sent = results.filter((r) => r.status === "fulfilled" && r.value.ok).length;
  return Response.json({ found: subscriptions.length, sent });
}
