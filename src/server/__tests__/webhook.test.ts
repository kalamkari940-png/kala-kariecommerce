import { describe, it, expect, vi, beforeEach } from "vitest";
import crypto from "node:crypto";
import { handleRazorpayWebhookRequest } from "../webhook";

const mocks = vi.hoisted(() => ({
  wooServerFetch: vi.fn()
}));

vi.mock("../woocommerce", () => ({
  wooServerFetch: mocks.wooServerFetch
}));

describe("Razorpay webhook handler", () => {
  const secret = "webhook_test_secret_123";

  beforeEach(() => {
    vi.clearAllMocks();
    process.env.RAZORPAY_WEBHOOK_SECRET = secret;
    mocks.wooServerFetch.mockResolvedValue([]);
  });

  it("rejects non-POST requests with 405", async () => {
    const req = new Request("http://localhost/api/razorpay/webhook", { method: "GET" });
    const res = await handleRazorpayWebhookRequest(req);
    expect(res.status).toBe(405);
  });

  it("rejects requests with invalid x-razorpay-signature with 401", async () => {
    const body = JSON.stringify({ event: "payment.captured" });
    const req = new Request("http://localhost/api/razorpay/webhook", {
      method: "POST",
      headers: { "x-razorpay-signature": "invalid_sig" },
      body
    });
    const res = await handleRazorpayWebhookRequest(req);
    expect(res.status).toBe(401);
  });

  it("accepts valid payment.captured webhook and checks WooCommerce order", async () => {
    const body = JSON.stringify({
      event: "payment.captured",
      payload: {
        payment: {
          entity: {
            id: "pay_Webhook123",
            order_id: "order_Webhook123",
            amount: 845000,
            email: "buyer@example.com"
          }
        }
      }
    });
    const sig = crypto.createHmac("sha256", secret).update(body).digest("hex");

    const req = new Request("http://localhost/api/razorpay/webhook", {
      method: "POST",
      headers: { "x-razorpay-signature": sig },
      body
    });
    const res = await handleRazorpayWebhookRequest(req);
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json).toEqual({ received: true });
    expect(mocks.wooServerFetch).toHaveBeenCalledWith("orders?search=pay_Webhook123");
  });

  it("returns 400 for malformed JSON even when signature matches", async () => {
    const body = "{bad json";
    const sig = crypto.createHmac("sha256", secret).update(body).digest("hex");
    const req = new Request("http://localhost/api/razorpay/webhook", {
      method: "POST",
      headers: { "x-razorpay-signature": sig },
      body
    });
    const res = await handleRazorpayWebhookRequest(req);
    expect(res.status).toBe(400);
  });
});
