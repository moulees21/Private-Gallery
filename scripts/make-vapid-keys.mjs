// Creates the keys for birthday notifications and prints them for you to copy.
// Run: node scripts/make-vapid-keys.mjs
import { generateKeyPairSync, randomBytes } from "node:crypto";

const { privateKey } = generateKeyPairSync("ec", { namedCurve: "P-256" });
const { x, y, d } = privateKey.export({ format: "jwk" });
const publicKey = Buffer.concat([Buffer.from([4]), Buffer.from(x, "base64url"), Buffer.from(y, "base64url")]).toString("base64url");

console.log("Add these lines to .env.local and to Vercel. Keep them secret.\n");
console.log(`NEXT_PUBLIC_VAPID_PUBLIC_KEY=${publicKey}`);
console.log(`VAPID_PRIVATE_KEY=${d}`);
console.log(`CRON_SECRET=${randomBytes(32).toString("hex")}`);
