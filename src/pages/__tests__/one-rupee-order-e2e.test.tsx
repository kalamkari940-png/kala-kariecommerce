// @vitest-environment jsdom
import React from "react";
import crypto from "node:crypto";
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { render, screen, fireEvent, cleanup, waitFor } from "@testing-library/react";
import { StoreProvider } from "@/providers/StoreProvider";
import { ShopPage } from "@/pages/Shop";
import { ProductDetailPage } from "@/pages/ProductDetail";
import { CartPage } from "@/pages/CartPage";
import { CheckoutPage } from "@/pages/CheckoutPage";
import { calculateOrderTotals } from "@/lib/pricing";
import { verifyRazorpayHmacSignature } from "@/server/payment-helpers";

const MOCK_WOO_TRIAL_PRODUCTS = [
  {
    id: 999,
    name: "Atelier Trial Swatch (₹1 Payment Test)",
    slug: "atelier-trial-swatch-test",
    price: "1",
    regular_price: "1",
    images: [{ id: 1, src: "/trial.jpg" }],
    categories: [{ id: 4, name: "Under 990", slug: "under-990" }],
    stock_status: "instock"
  }
];

const mocks = vi.hoisted(() => ({
  navigate: vi.fn(),
  createRazorpayOrderServerFn: vi.fn(),
  verifyRazorpayPaymentServerFn: vi.fn(),
  createDirectWooCommerceOrderServerFn: vi.fn(),
  openRazorpayCheckout: vi.fn(),
  getWooProductsServerFn: vi.fn().mockResolvedValue([]),
  getWooReviewsServerFn: vi.fn().mockResolvedValue([]),
  loginWooCustomerServerFn: vi.fn(),
  getWooCustomerOrdersServerFn: vi.fn().mockResolvedValue([])
}));

vi.mock("@tanstack/react-router", () => ({
  Link: ({ children, to, ...props }: any) => (
    <a href={typeof to === "string" ? to : "#"} {...props}>
      {children}
    </a>
  ),
  useNavigate: () => mocks.navigate
}));

vi.mock("@/server/payment", () => ({
  createRazorpayOrderServerFn: mocks.createRazorpayOrderServerFn,
  verifyRazorpayPaymentServerFn: mocks.verifyRazorpayPaymentServerFn,
  createDirectWooCommerceOrderServerFn: mocks.createDirectWooCommerceOrderServerFn
}));

vi.mock("@/services/payment/razorpay", () => ({
  openRazorpayCheckout: mocks.openRazorpayCheckout
}));

vi.mock("@/server/woocommerce", () => ({
  getWooProductsServerFn: mocks.getWooProductsServerFn,
  getWooReviewsServerFn: mocks.getWooReviewsServerFn,
  loginWooCustomerServerFn: mocks.loginWooCustomerServerFn,
  getWooCustomerOrdersServerFn: mocks.getWooCustomerOrdersServerFn,
  verifyAdminPasswordServerFn: vi.fn(),
  getWooProductBySlugServerFn: vi.fn().mockResolvedValue(null),
  getWooCategoriesServerFn: vi.fn().mockResolvedValue([]),
  createWooReviewServerFn: vi.fn(),
  registerWooCustomerServerFn: vi.fn(),
  getWooCustomerProfileServerFn: vi.fn().mockResolvedValue(null),
  updateWooCustomerAddressServerFn: vi.fn(),
  adminCreateWooProductServerFn: vi.fn(),
  adminUpdateWooProductServerFn: vi.fn(),
  adminDeleteWooProductServerFn: vi.fn(),
  adminUpdateWooOrderStatusServerFn: vi.fn(),
  submitContactInquiryServerFn: vi.fn()
}));

describe("Real-User E2E Journey: ₹1 Product Order Placement", () => {
  const testSecret = "rzp_test_secret_for_e2e";

  afterEach(() => {
    cleanup();
  });

  beforeEach(() => {
    localStorage.clear();
    vi.clearAllMocks();
    mocks.getWooProductsServerFn.mockResolvedValue(MOCK_WOO_TRIAL_PRODUCTS);
  });

  it("completes full user journey: Shop -> Product Detail -> Cart (₹1) -> Sign In -> Razorpay ₹1 (100 paise) -> Order Confirmed", async () => {
    // 1. User browses Shop under "Under 990" and finds the ₹1 product
    const shopView = render(
      <StoreProvider>
        <ShopPage searchParams={{ category: "Under 990" }} />
      </StoreProvider>
    );
    expect(await screen.findByText("Atelier Trial Swatch (₹1 Payment Test)")).toBeTruthy();
    shopView.unmount();

    // 2. User opens Product Detail and adds the ₹1 product to bag
    const detailView = render(
      <StoreProvider>
        <ProductDetailPage slug="atelier-trial-swatch-test" />
      </StoreProvider>
    );
    expect(
      await screen.findByRole("heading", { name: "Atelier Trial Swatch (₹1 Payment Test)" })
    ).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: /add to shopping bag/i }));

    await waitFor(() => {
      const savedCart = JSON.parse(localStorage.getItem("kalamkari_woo_cart_v1") || "[]");
      expect(savedCart).toHaveLength(1);
      expect(savedCart[0].slug).toBe("atelier-trial-swatch-test");
    });
    detailView.unmount();

    // 3. User reviews CartPage and confirms item is in bag
    const cartView = render(
      <StoreProvider>
        <CartPage />
      </StoreProvider>
    );
    expect(await screen.findByText("Shopping Bag (1)")).toBeTruthy();
    expect(screen.getByText("Proceed to Checkout")).toBeTruthy();
    cartView.unmount();

    // 4. User enters CheckoutPage, signs in inline, and places ₹1 order
    mocks.loginWooCustomerServerFn.mockResolvedValueOnce({
      token: "jwt_real_user",
      user: {
        id: 77,
        email: "tester@kalamkari.in",
        first_name: "Priya",
        last_name: "Sundaram",
        billing: {
          phone: "+91 98400 12345",
          address_1: "42 Wallace Garden",
          city: "Chennai",
          state: "Tamil Nadu",
          postcode: "600006"
        }
      }
    });

    mocks.createRazorpayOrderServerFn.mockImplementationOnce(async ({ data }: any) => {
      expect(data.items[0].product_id).toBe(999);
      expect(data.items[0].quantity).toBe(1);
      const totals = calculateOrderTotals([{ unitPrice: 1, quantity: 1, freeShipping: true }]);
      expect(totals.grandTotal).toBe(1);
      return {
        orderId: "order_OneRupeeE2E",
        amount: totals.grandTotal * 100, // 100 paise = ₹1
        currency: "INR",
        keyId: "rzp_test_key"
      };
    });

    mocks.openRazorpayCheckout.mockImplementationOnce(async (opts: any) => {
      expect(opts.amount).toBe(100);
      expect(opts.orderId).toBe("order_OneRupeeE2E");
      const paymentId = "pay_OneRupeeRealTest";
      const signature = crypto
        .createHmac("sha256", testSecret)
        .update(`${opts.orderId}|${paymentId}`)
        .digest("hex");
      return {
        razorpay_order_id: opts.orderId,
        razorpay_payment_id: paymentId,
        razorpay_signature: signature
      };
    });

    mocks.verifyRazorpayPaymentServerFn.mockImplementationOnce(async ({ data }: any) => {
      const valid = verifyRazorpayHmacSignature(
        data.razorpay_order_id,
        data.razorpay_payment_id,
        data.razorpay_signature,
        testSecret
      );
      expect(valid).toBe(true);
      return {
        verified: true,
        orderId: 9001,
        orderNumber: "9001",
        order: {
          id: 9001,
          number: "9001",
          status: "processing",
          total: "1",
          transaction_id: data.razorpay_payment_id
        }
      };
    });

    render(
      <StoreProvider>
        <CheckoutPage />
      </StoreProvider>
    );

    // Inline login at checkout
    fireEvent.change(screen.getByPlaceholderText("name@example.com"), {
      target: { value: "tester@kalamkari.in" }
    });
    fireEvent.change(screen.getByPlaceholderText("••••••••"), {
      target: { value: "password123" }
    });
    fireEvent.click(screen.getByRole("button", { name: /sign in & continue checkout/i }));

    // Wait for customer address prefill, then submit Razorpay Payment
    await screen.findByDisplayValue("42 Wallace Garden");
    const payBtn = await screen.findByRole("button", {
      name: /proceed to razorpay payment/i
    });
    fireEvent.submit(payBtn.closest("form")!);

    // 5. Order Confirmation & Cart Cleared
    expect(await screen.findByText("Thank You for Your Order")).toBeTruthy();
    expect(screen.getAllByText(/#9001/).length).toBeGreaterThan(0);
    expect(screen.getByText("pay_OneRupeeRealTest")).toBeTruthy();
    expect(screen.getByText("₹1")).toBeTruthy();
    await waitFor(() => {
      expect(JSON.parse(localStorage.getItem("kalamkari_woo_cart_v1") || "[]")).toEqual([]);
    });
  });
});
