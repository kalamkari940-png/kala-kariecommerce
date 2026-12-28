import { createServerFn } from "@tanstack/react-start";
import { calculateOrderTotals } from "@/lib/pricing";

interface OrderLineItemInput {
  product_id: number;
  quantity: number;
  name?: string;
  price?: number;
  size?: string;
}

interface CreateRazorpayOrderInput {
  items: OrderLineItemInput[];
  couponCode?: string;
  currency?: string;
  receipt?: string;
  notes?: Record<string, string>;
}

interface VerifyRazorpayPaymentInput {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
  checkoutPayload: {
    billing: any;
    shipping: any;
    payment_method: string;
    payment_method_title?: string;
    coupon_code?: string;
    customer_note?: string;
    customer_id?: number;
    line_items: OrderLineItemInput[];
  };
}

async function resolveServerOrderTotals(items: OrderLineItemInput[], couponCode?: string) {
  if (!Array.isArray(items) || items.length === 0) {
    throw new Error("Cannot create an order with an empty cart.");
  }

  const { getWooCredentials } = await import("./env");
  const { wooServerFetch } = await import("./woocommerce");
  const { seedProducts } = await import("@/constants/seedCatalog");
  const { url, ck, cs } = getWooCredentials();

  let wooProductsById = new Map<number, number>();
  if (url && ck && cs) {
    try {
      const ids = Array.from(new Set(items.map((i) => Number(i.product_id)).filter(Boolean)));
      if (ids.length > 0) {
        const fetched = await wooServerFetch<any[]>(`products?include=${ids.join(",")}&per_page=100`);
        for (const p of fetched || []) {
          const price = parseFloat(p.price || p.regular_price);
          if (Number.isFinite(price) && price > 0) {
            wooProductsById.set(Number(p.id), price);
          }
        }
      }
    } catch (err) {
      console.warn("Unable to resolve live WooCommerce prices, checking catalog fallback:", err);
    }
  }

  const pricedItems = items.map((item) => {
    const id = Number(item.product_id);
    const qty = Math.max(1, Math.floor(Number(item.quantity) || 1));
    const wooPrice = wooProductsById.get(id);
    const seedMatch = seedProducts.find((p) => Number(p.id) === id);
    const unitPrice = wooPrice ?? (seedMatch ? Number(seedMatch.price) : undefined);

    if (!unitPrice || unitPrice <= 0) {
      throw new Error(`Unable to verify price for product ID ${id}.`);
    }
    return {
      unitPrice,
      quantity: qty,
      freeShipping: Boolean(seedMatch?.freeShipping)
    };
  });

  return calculateOrderTotals(pricedItems, couponCode);
}

/**
 * Server Function: Create Razorpay Order on Razorpay API (POST /v1/orders)
 * Computes authoritative totals on the server.
 */
export const createRazorpayOrderServerFn = createServerFn({ method: "POST" })
  .validator((d: CreateRazorpayOrderInput) => d)
  .handler(async ({ data }) => {
    const { getRazorpayCredentials } = await import("./env");
    const { keyId, keySecret } = getRazorpayCredentials();

    if (!keyId || !keySecret) {
      throw new Error("Razorpay credentials are not configured on the server.");
    }

    const totals = await resolveServerOrderTotals(data.items, data.couponCode);
    const amountInPaise = Math.max(100, Math.round(totals.grandTotal * 100));
    const receipt = data.receipt || `rcpt_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    const auth = Buffer.from(`${keyId}:${keySecret}`).toString("base64");

    const response = await fetch("https://api.razorpay.com/v1/orders", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Basic ${auth}`
      },
      body: JSON.stringify({
        amount: amountInPaise,
        currency: data.currency || "INR",
        receipt,
        notes: {
          brand: "Kalamkari Atelier",
          ...(data.notes || {})
        }
      })
    });

    if (!response.ok) {
      const errorText = await response.text();
      let parsed = errorText;
      try {
        const errObj = JSON.parse(errorText);
        if (errObj.error?.description) parsed = errObj.error.description;
      } catch {}
      throw new Error(`Razorpay Order Creation Failed (${response.status}): ${parsed}`);
    }

    const order = await response.json();
    return {
      orderId: order.id,
      amount: order.amount,
      currency: order.currency,
      keyId,
      totals
    };
  });

/**
 * Server Function: Cryptographically verify Razorpay signature and create paid WooCommerce order
 */
export const verifyRazorpayPaymentServerFn = createServerFn({ method: "POST" })
  .validator((d: VerifyRazorpayPaymentInput) => d)
  .handler(async ({ data }) => {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature, checkoutPayload } = data;

    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
      throw new Error("Missing required Razorpay verification fields (order_id, payment_id, or signature).");
    }

    const { getRazorpayCredentials, getWooCredentials } = await import("./env");
    const { verifyRazorpayHmacSignature } = await import("./payment-helpers");
    const { wooServerFetch } = await import("./woocommerce");

    const { keySecret } = getRazorpayCredentials();
    if (!keySecret) {
      throw new Error("Razorpay Secret Key is not configured on the server.");
    }

    const isSignatureValid = verifyRazorpayHmacSignature(
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
      keySecret
    );

    if (!isSignatureValid) {
      throw new Error("Payment verification failed: Invalid Razorpay cryptographic signature.");
    }

    const { url: wooUrl, ck: wooCk, cs: wooCs } = getWooCredentials();
    if (!wooUrl || !wooCk || !wooCs) {
      throw new Error(
        `Payment verified (${razorpay_payment_id}), but store order backend is not configured. Please contact support with your payment ID.`
      );
    }

    const totals = await resolveServerOrderTotals(
      checkoutPayload.line_items,
      checkoutPayload.coupon_code
    );

    try {
      const createdWooOrder = await wooServerFetch<any>("orders", {
        method: "POST",
        body: JSON.stringify({
          status: "processing",
          set_paid: true,
          transaction_id: razorpay_payment_id,
          payment_method: "razorpay",
          payment_method_title: "Razorpay (UPI / Card / NetBanking)",
          customer_id: checkoutPayload.customer_id || 0,
          billing: checkoutPayload.billing,
          shipping: checkoutPayload.shipping,
          customer_note: checkoutPayload.customer_note || "",
          shipping_lines:
            totals.shippingCost > 0
              ? [{ method_id: "flat_rate", method_title: "Standard Shipping", total: String(totals.shippingCost) }]
              : [],
          line_items: checkoutPayload.line_items.map((item) => ({
            product_id: item.product_id,
            quantity: item.quantity
          }))
        })
      });

      return {
        verified: true,
        orderId: createdWooOrder.id,
        orderNumber: createdWooOrder.number || String(createdWooOrder.id),
        order: createdWooOrder
      };
    } catch (wooErr: any) {
      console.error("[CRITICAL] Payment verified but WooCommerce order creation failed:", {
        razorpay_order_id,
        razorpay_payment_id,
        error: wooErr?.message
      });
      throw new Error(
        `Payment received (${razorpay_payment_id}), but order sync failed: ${wooErr?.message || "Store API error"}. Please contact support with your payment ID.`
      );
    }
  });

/**
 * Server Function: Direct WooCommerce Order Creation (e.g., Cash on Delivery / Pay on Delivery)
 */
export const createDirectWooCommerceOrderServerFn = createServerFn({ method: "POST" })
  .validator((d: { checkoutPayload: any }) => d)
  .handler(async ({ data }) => {
    const { checkoutPayload } = data;
    const { wooServerFetch } = await import("./woocommerce");

    const createdWooOrder = await wooServerFetch<any>("orders", {
      method: "POST",
      body: JSON.stringify({
        status: "processing",
        payment_method: checkoutPayload.payment_method || "cod",
        payment_method_title: checkoutPayload.payment_method_title || "Cash on Delivery",
        customer_id: checkoutPayload.customer_id || 0,
        billing: checkoutPayload.billing,
        shipping: checkoutPayload.shipping,
        customer_note: checkoutPayload.customer_note || "",
        line_items: (checkoutPayload.line_items || []).map((item: any) => ({
          product_id: item.product_id,
          quantity: item.quantity
        }))
      })
    });

    return {
      success: true,
      orderId: createdWooOrder.id,
      orderNumber: createdWooOrder.number || String(createdWooOrder.id),
      order: createdWooOrder
    };
  });
