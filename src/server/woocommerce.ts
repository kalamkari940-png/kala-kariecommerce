import { createServerFn } from "@tanstack/react-start";
import crypto from "node:crypto";

const PRODUCT_CACHE_TTL_MS = 60_000;
let productCache: { key: string; data: any[]; expiresAt: number } | null = null;

export function invalidateWooProductCache() {
  productCache = null;
}

export async function wooServerFetch<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const { getWooCredentials } = await import("./env");
  const { url, ck, cs } = getWooCredentials();

  if (!url || !ck || !cs) {
    throw new Error("WooCommerce credentials are not configured on the server.");
  }

  const cleanEndpoint = endpoint.replace(/^\//, "");
  const urlObj = new URL(`${url}/wp-json/wc/v3/${cleanEndpoint}`);
  if (!urlObj.searchParams.has("consumer_key")) {
    urlObj.searchParams.set("consumer_key", ck);
    urlObj.searchParams.set("consumer_secret", cs);
  }

  const auth = Buffer.from(`${ck}:${cs}`).toString("base64");
  const res = await fetch(urlObj.toString(), {
    ...options,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Basic ${auth}`,
      ...(options.headers || {})
    }
  });

  if (!res.ok) {
    const errText = await res.text();
    let parsedErr = errText;
    try {
      const errJson = JSON.parse(errText);
      if (errJson.message) parsedErr = errJson.message;
    } catch {}
    throw new Error(`WooCommerce API Error (${res.status}): ${parsedErr}`);
  }

  return res.json() as Promise<T>;
}

async function assertAdminPassword(password?: string): Promise<void> {
  const { getAdminPassword } = await import("./env");
  const expected = getAdminPassword();
  if (!expected || !password) {
    throw new Error("Unauthorized: Invalid admin password.");
  }
  const a = Buffer.from(password);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    throw new Error("Unauthorized: Invalid admin password.");
  }
}

export const verifyAdminPasswordServerFn = createServerFn({ method: "POST" })
  .validator((d: { password: string }) => d)
  .handler(async ({ data }) => {
    try {
      await assertAdminPassword(data?.password);
      return { valid: true };
    } catch {
      return { valid: false };
    }
  });

export const getWooProductsServerFn = createServerFn({ method: "POST" })
  .validator((d: { query?: string } | undefined) => d || {})
  .handler(async ({ data }) => {
    const query = data?.query || "per_page=100";
    const now = Date.now();
    if (productCache && productCache.key === query && productCache.expiresAt > now) {
      return productCache.data;
    }

    const products = await wooServerFetch<any[]>(`products?${query}`);
    if (Array.isArray(products) && products.length > 0) {
      productCache = { key: query, data: products, expiresAt: now + PRODUCT_CACHE_TTL_MS };
    }
    return products;
  });

export const getWooProductBySlugServerFn = createServerFn({ method: "POST" })
  .validator((d: { slug: string }) => d)
  .handler(async ({ data }) => {
    const prods = await wooServerFetch<any[]>(`products?slug=${encodeURIComponent(data.slug)}`);
    return Array.isArray(prods) && prods.length > 0 ? prods[0] : null;
  });

export const getWooCategoriesServerFn = createServerFn({ method: "GET" }).handler(async () => {
  return wooServerFetch<any[]>("products/categories");
});

export const getWooReviewsServerFn = createServerFn({ method: "POST" })
  .validator((d: { productId: number }) => d)
  .handler(async ({ data }) => {
    return wooServerFetch<any[]>(`products/reviews?product=${data.productId}`);
  });

export const createWooReviewServerFn = createServerFn({ method: "POST" })
  .validator((d: { productId: number; review: string; rating: number; reviewer: string; reviewer_email: string }) => d)
  .handler(async ({ data }) => {
    return wooServerFetch<any>("products/reviews", {
      method: "POST",
      body: JSON.stringify({
        product_id: data.productId,
        review: data.review,
        rating: data.rating,
        reviewer: data.reviewer,
        reviewer_email: data.reviewer_email
      })
    });
  });

export const loginWooCustomerServerFn = createServerFn({ method: "POST" })
  .validator((d: { username: string; password: string }) => d)
  .handler(async ({ data }) => {
    const { getWooCredentials } = await import("./env");
    const { url } = getWooCredentials();
    if (!url) {
      throw new Error("Store authentication service is not configured.");
    }

    const res = await fetch(`${url}/wp-json/jwt-auth/v1/token`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username: data.username, password: data.password })
    });

    if (!res.ok) {
      const errText = await res.text();
      let msg = "Invalid email or password.";
      try {
        const parsed = JSON.parse(errText);
        if (parsed.message) msg = parsed.message.replace(/<[^>]*>?/gm, "").trim();
      } catch {}
      throw new Error(msg);
    }

    const jwtData = await res.json();
    const customer = await wooServerFetch<any>(`customers/${jwtData.user_id || "me"}`);
    return { token: jwtData.token, user: customer };
  });

export const registerWooCustomerServerFn = createServerFn({ method: "POST" })
  .validator((d: { email: string; password: string; first_name?: string; last_name?: string }) => d)
  .handler(async ({ data }) => {
    return wooServerFetch<any>("customers", {
      method: "POST",
      body: JSON.stringify({
        email: data.email,
        password: data.password,
        first_name: data.first_name || "",
        last_name: data.last_name || "",
        username: data.email
      })
    });
  });

export const getWooCustomerOrdersServerFn = createServerFn({ method: "POST" })
  .validator((d: { customerId: number | string }) => d)
  .handler(async ({ data }) => {
    return wooServerFetch<any[]>(`orders?customer=${encodeURIComponent(String(data.customerId))}`);
  });

export const getWooCustomerProfileServerFn = createServerFn({ method: "POST" })
  .validator((d: { customerId: number | string }) => d)
  .handler(async ({ data }) => {
    return wooServerFetch<any>(`customers/${encodeURIComponent(String(data.customerId))}`);
  });

export const updateWooCustomerAddressServerFn = createServerFn({ method: "POST" })
  .validator((d: { customerId: number | string; billing?: any; shipping?: any }) => d)
  .handler(async ({ data }) => {
    return wooServerFetch<any>(`customers/${encodeURIComponent(String(data.customerId))}`, {
      method: "PUT",
      body: JSON.stringify({ billing: data.billing, shipping: data.shipping })
    });
  });

export const adminCreateWooProductServerFn = createServerFn({ method: "POST" })
  .validator((d: { adminPassword: string; product: any }) => d)
  .handler(async ({ data }) => {
    await assertAdminPassword(data.adminPassword);
    const created = await wooServerFetch<any>("products", {
      method: "POST",
      body: JSON.stringify({
        name: data.product.name,
        slug: data.product.slug,
        type: "simple",
        regular_price: String(data.product.regular_price || data.product.price || 0),
        description: data.product.description || "",
        images: data.product.image ? [{ src: data.product.image }] : []
      })
    });
    invalidateWooProductCache();
    return created;
  });

export const adminUpdateWooProductServerFn = createServerFn({ method: "POST" })
  .validator((d: { adminPassword: string; id: number | string; patch: any }) => d)
  .handler(async ({ data }) => {
    await assertAdminPassword(data.adminPassword);
    const payload: Record<string, any> = {};
    if (data.patch.name) payload.name = data.patch.name;
    if (data.patch.price !== undefined) payload.regular_price = String(data.patch.price);
    if (data.patch.description) payload.description = data.patch.description;

    const updated = await wooServerFetch<any>(`products/${encodeURIComponent(String(data.id))}`, {
      method: "PUT",
      body: JSON.stringify(payload)
    });
    invalidateWooProductCache();
    return updated;
  });

export const adminDeleteWooProductServerFn = createServerFn({ method: "POST" })
  .validator((d: { adminPassword: string; id: number | string }) => d)
  .handler(async ({ data }) => {
    await assertAdminPassword(data.adminPassword);
    await wooServerFetch(`products/${encodeURIComponent(String(data.id))}?force=true`, { method: "DELETE" });
    invalidateWooProductCache();
    return { deleted: true };
  });

export const adminUpdateWooOrderStatusServerFn = createServerFn({ method: "POST" })
  .validator((d: { adminPassword: string; id: number | string; status: string }) => d)
  .handler(async ({ data }) => {
    await assertAdminPassword(data.adminPassword);
    await wooServerFetch(`orders/${encodeURIComponent(String(data.id))}`, {
      method: "PUT",
      body: JSON.stringify({ status: data.status.toLowerCase() })
    });
    return { updated: true };
  });

export const submitContactInquiryServerFn = createServerFn({ method: "POST" })
  .validator((d: { name: string; email: string; phone?: string; subject: string; message: string }) => d)
  .handler(async ({ data }) => {
    if (!data.name?.trim() || !data.email?.trim() || !data.subject?.trim() || !data.message?.trim()) {
      throw new Error("Please complete all required inquiry fields.");
    }
    const referenceId = `INQ-${Date.now().toString(36).toUpperCase()}`;
    console.info("[Kalamkari Contact Inquiry]", {
      referenceId,
      name: data.name.trim(),
      email: data.email.trim(),
      phone: data.phone?.trim() || "",
      subject: data.subject.trim(),
      messageLength: data.message.trim().length,
      receivedAt: new Date().toISOString()
    });
    return { success: true, referenceId };
  });
