// @vitest-environment jsdom
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { openRazorpayCheckout } from "../razorpay";

describe("Razorpay client SDK failure cases", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  beforeEach(() => {
    delete (window as any).Razorpay;
    vi.restoreAllMocks();
  });

  it("throws when Razorpay key is missing", async () => {
    vi.stubEnv("VITE_RAZORPAY_KEY_ID", "");
    (window as any).Razorpay = vi.fn();
    await expect(
      openRazorpayCheckout({ key: "", orderId: "order_123", amount: 50000 })
    ).rejects.toThrow("Razorpay Key ID is missing");
  });

  it("rejects with user-friendly message when customer dismisses/cancels modal", async () => {
    let capturedOptions: any;
    (window as any).Razorpay = function MockRazorpay(opts: any) {
      capturedOptions = opts;
      return {
        on: vi.fn(),
        open: () => {
          capturedOptions.modal.ondismiss();
        }
      };
    };

    await expect(
      openRazorpayCheckout({ key: "rzp_test_123", orderId: "order_123", amount: 50000 })
    ).rejects.toThrow("Payment was cancelled. Your shopping bag is intact and no funds were deducted.");
  });

  it("rejects with bank/gateway reason when payment.failed event fires", async () => {
    const handlers: Record<string, Function> = {};
    (window as any).Razorpay = function MockRazorpay() {
      return {
        on: (event: string, cb: Function) => {
          handlers[event] = cb;
        },
        open: () => {
          handlers["payment.failed"]({
            error: { description: "Insufficient funds in UPI account" }
          });
        }
      };
    };

    await expect(
      openRazorpayCheckout({ key: "rzp_test_123", orderId: "order_123", amount: 50000 })
    ).rejects.toThrow("Payment Failed: Insufficient funds in UPI account");
  });

  it("rejects if Razorpay handler returns without razorpay_payment_id", async () => {
    let capturedOptions: any;
    (window as any).Razorpay = function MockRazorpay(opts: any) {
      capturedOptions = opts;
      return {
        on: vi.fn(),
        open: () => {
          capturedOptions.handler({ razorpay_order_id: "order_123" });
        }
      };
    };

    await expect(
      openRazorpayCheckout({ key: "rzp_test_123", orderId: "order_123", amount: 50000 })
    ).rejects.toThrow("missing transaction identifiers");
  });

  it("rejects cleanly if window.Razorpay constructor throws", async () => {
    (window as any).Razorpay = function BrokenRazorpay() {
      throw new Error("Invalid key format");
    };

    await expect(
      openRazorpayCheckout({ key: "rzp_bad", orderId: "order_123", amount: 50000 })
    ).rejects.toThrow("Failed to initialize Razorpay checkout: Invalid key format");
  });
});
