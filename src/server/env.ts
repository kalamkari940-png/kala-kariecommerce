import fs from "node:fs";
import path from "node:path";

let envLoaded = false;

export function ensureServerEnv(): void {
  if (envLoaded) return;
  envLoaded = true;
  try {
    const envPath = path.resolve(process.cwd(), ".env");
    if (!fs.existsSync(envPath)) return;
    const content = fs.readFileSync(envPath, "utf-8");
    for (const line of content.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith("#")) continue;
      const eqIdx = trimmed.indexOf("=");
      if (eqIdx > 0) {
        const key = trimmed.slice(0, eqIdx).trim();
        const val = trimmed.slice(eqIdx + 1).trim().replace(/^["']|["']$/g, "");
        if (key && !process.env[key]) {
          process.env[key] = val;
        }
      }
    }
  } catch {
    // Ignore file-system read errors in serverless runtimes where env vars are injected
  }
}

export function getRazorpayCredentials(): { keyId: string; keySecret: string } {
  ensureServerEnv();
  const keyId = process.env.RAZORPAY_KEY_ID || process.env.VITE_RAZORPAY_KEY_ID || "";
  const keySecret = process.env.RAZORPAY_KEY_SECRET || "";
  return { keyId, keySecret };
}

export function getWooCredentials(): { url: string; ck: string; cs: string } {
  ensureServerEnv();
  const rawUrl = process.env.WOOCOMMERCE_URL || process.env.VITE_WOOCOMMERCE_URL || "";
  const url = rawUrl
    ? (/^https?:\/\//i.test(rawUrl) ? rawUrl : `https://${rawUrl}`).replace(/\/$/, "")
    : "";
  const ck = process.env.WOOCOMMERCE_CONSUMER_KEY || "";
  const cs = process.env.WOOCOMMERCE_CONSUMER_SECRET || "";
  return { url, ck, cs };
}

export function getAdminPassword(): string {
  ensureServerEnv();
  return process.env.ADMIN_PASSWORD || "";
}
