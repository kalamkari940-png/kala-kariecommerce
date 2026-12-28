import { ensureServerEnv } from "./env";
import { verifyRazorpayWebhookSignature } from "./payment-helpers";
import { wooServerFetch } from "./woocommerce";

export async function handleRazorpayWebhookRequest(request: Request): Promise<Response> {
  if (request.method !== "POST") {
    return new Response(JSON.stringify({ error: "Method Not Allowed" }), {
      status: 405,
      headers: { "content-type": "application/json" }
    });
  }

  ensureServerEnv();
  const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET || process.env.RAZORPAY_KEY_SECRET || "";
  const signature = request.headers.get("x-razorpay-signature") || "";

  if (!webhookSecret) {
    return new Response(JSON.stringify({ error: "Webhook secret is not configured" }), {
      status: 500,
      headers: { "content-type": "application/json" }
    });
  }

  const rawBody = await request.text();
  if (!verifyRazorpayWebhookSignature(rawBody, signature, webhookSecret)) {
    return new Response(JSON.stringify({ error: "Invalid webhook signature" }), {
      status: 401,
      headers: { "content-type": "application/json" }
    });
  }

  try {
    const event = JSON.parse(rawBody);
    const eventType = event?.event;

    if (eventType === "payment.captured" || eventType === "order.paid") {
      const payment = event?.payload?.payment?.entity;
      const paymentId = payment?.id;
      const orderId = payment?.order_id;

      if (paymentId) {
        const existing = await wooServerFetch<any[]>(`orders?search=${encodeURIComponent(paymentId)}`).catch(() => []);
        const alreadyRecorded = Array.isArray(existing) && existing.some((o) => o.transaction_id === paymentId);

        if (!alreadyRecorded) {
          console.info("[Razorpay Webhook] Payment captured without WooCommerce order:", {
            eventType,
            paymentId,
            orderId,
            amountPaise: payment?.amount,
            email: payment?.email,
            contact: payment?.contact
          });
        }
      }
    }

    return new Response(JSON.stringify({ received: true }), {
      status: 200,
      headers: { "content-type": "application/json" }
    });
  } catch (err: any) {
    return new Response(JSON.stringify({ error: err?.message || "Webhook processing failed" }), {
      status: 400,
      headers: { "content-type": "application/json" }
    });
  }
}
