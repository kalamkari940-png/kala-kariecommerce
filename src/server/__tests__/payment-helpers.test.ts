import crypto from "node:crypto";
import { describe, expect, it } from "vitest";
import {
  verifyRazorpayHmacSignature,
  verifyRazorpayWebhookSignature
} from "../payment-helpers";

describe("Razorpay HMAC signature verification", () => {
  const secret = "test_razorpay_secret_key";
  const orderId = "order_Test12345";
  const paymentId = "pay_Test67890";

  it("accepts a valid payment HMAC-SHA256 signature", () => {
    const validSig = crypto
      .createHmac("sha256", secret)
      .update(`${orderId}|${paymentId}`)
      .digest("hex");

    expect(verifyRazorpayHmacSignature(orderId, paymentId, validSig, secret)).toBe(true);
  });

  it("rejects tampered orderId, paymentId, wrong secret, or empty fields", () => {
    const validSig = crypto
      .createHmac("sha256", secret)
      .update(`${orderId}|${paymentId}`)
      .digest("hex");

    expect(verifyRazorpayHmacSignature("order_Tampered", paymentId, validSig, secret)).toBe(false);
    expect(verifyRazorpayHmacSignature(orderId, "pay_Tampered", validSig, secret)).toBe(false);
    expect(verifyRazorpayHmacSignature(orderId, paymentId, validSig, "wrong_secret")).toBe(false);
    expect(verifyRazorpayHmacSignature("", paymentId, validSig, secret)).toBe(false);
    expect(verifyRazorpayHmacSignature(orderId, paymentId, "short", secret)).toBe(false);
  });

  it("verifies valid webhook payload signatures and rejects tampered payloads", () => {
    const rawBody = JSON.stringify({ event: "payment.captured", payload: { payment: { entity: { id: paymentId } } } });
    const webhookSig = crypto
      .createHmac("sha256", secret)
      .update(rawBody)
      .digest("hex");

    expect(verifyRazorpayWebhookSignature(rawBody, webhookSig, secret)).toBe(true);
    expect(verifyRazorpayWebhookSignature(rawBody + " ", webhookSig, secret)).toBe(false);
    expect(verifyRazorpayWebhookSignature(rawBody, "bad_sig", secret)).toBe(false);
  });
});
