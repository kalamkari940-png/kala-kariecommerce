// @vitest-environment jsdom
import React from "react";
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { render, screen, fireEvent, cleanup, waitFor } from "@testing-library/react";
import { StoreProvider } from "@/providers/StoreProvider";
import { CheckoutPage } from "@/pages/CheckoutPage";

const MOCK_WOO_PRODUCTS = [
  {
    id: 101,
    name: "Aaradhya Zardozi Silk Anarkali",
    slug: "aaradhya-zardozi-silk-anarkali",
    price: "8450",
    regular_price: "9950",
    images: [{ id: 1, src: "/p1.jpg" }],
    stock_status: "instock"
  }
];

const mocks = vi.hoisted(() => ({
  navigate: vi.fn(),
  createRazorpayOrderServerFn: vi.fn(),
  verifyRazorpayPaymentServerFn: vi.fn(),
  createDirectWooCommerceOrderServerFn: vi.fn(),
  openRazorpayCheckout: vi.fn(),
  getWooProductsServerFn: vi.fn().mockResolvedValue([])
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
  verifyAdminPasswordServerFn: vi.fn(),
  getWooProductBySlugServerFn: vi.fn(),
  getWooCategoriesServerFn: vi.fn(),
  getWooReviewsServerFn: vi.fn(),
  createWooReviewServerFn: vi.fn(),
  loginWooCustomerServerFn: vi.fn(),
  registerWooCustomerServerFn: vi.fn(),
  getWooCustomerOrdersServerFn: vi.fn().mockResolvedValue([]),
  getWooCustomerProfileServerFn: vi.fn(),
  updateWooCustomerAddressServerFn: vi.fn(),
  adminCreateWooProductServerFn: vi.fn(),
  adminUpdateWooProductServerFn: vi.fn(),
  adminDeleteWooProductServerFn: vi.fn(),
  adminUpdateWooOrderStatusServerFn: vi.fn(),
  submitContactInquiryServerFn: vi.fn()
}));

const seedCart = () => {
  localStorage.setItem(
    "kalamkari_woo_cart_v1",
    JSON.stringify([{ slug: "aaradhya-zardozi-silk-anarkali", size: "M", qty: 1 }])
  );
};

const seedLoggedInUser = (withAddress = true) => {
  localStorage.setItem(
    "kalamkari_woo_user",
    JSON.stringify({
      id: 12,
      email: "ananya@example.com",
      first_name: "Ananya",
      last_name: "Ramachandran",
      billing: withAddress
        ? {
            phone: "+91 98400 12345",
            address_1: "42 Wallace Garden",
            city: "Chennai",
            state: "Tamil Nadu",
            postcode: "600006"
          }
        : {}
    })
  );
};

describe("Payment QA Failure Matrix (CheckoutPage)", () => {
  afterEach(() => {
    cleanup();
  });

  beforeEach(() => {
    localStorage.clear();
    vi.clearAllMocks();
    mocks.getWooProductsServerFn.mockResolvedValue(MOCK_WOO_PRODUCTS);
  });

  it("QA-1: Empty cart blocks checkout and shows empty bag screen", () => {
    render(
      <StoreProvider>
        <CheckoutPage />
      </StoreProvider>
    );
    expect(screen.getByText("Your Shopping Bag is Empty")).toBeTruthy();
    expect(mocks.createRazorpayOrderServerFn).not.toHaveBeenCalled();
  });

  it("QA-2: Unauthenticated customer sees sign-in gate and cannot initiate payment", async () => {
    seedCart();
    render(
      <StoreProvider>
        <CheckoutPage />
      </StoreProvider>
    );
    expect(await screen.findByText("Sign In to Complete Checkout")).toBeTruthy();
    expect(screen.queryByRole("button", { name: /proceed to razorpay payment/i })).toBeNull();
    expect(mocks.createRazorpayOrderServerFn).not.toHaveBeenCalled();
  });

  it("QA-3: Missing shipping address fields block payment before calling server", async () => {
    seedCart();
    seedLoggedInUser(false);
    render(
      <StoreProvider>
        <CheckoutPage />
      </StoreProvider>
    );
    const payBtn = await screen.findByRole("button", { name: /proceed to razorpay payment/i });
    fireEvent.submit(payBtn.closest("form")!);

    expect(await screen.findByText("Please fill in all required shipping address fields.")).toBeTruthy();
    expect(mocks.createRazorpayOrderServerFn).not.toHaveBeenCalled();
  });

  it("QA-4: Server order creation failure stops flow before opening Razorpay modal", async () => {
    seedCart();
    seedLoggedInUser(true);
    mocks.createRazorpayOrderServerFn.mockRejectedValueOnce(
      new Error("Razorpay Order Creation Failed (401): Authentication failed")
    );

    render(
      <StoreProvider>
        <CheckoutPage />
      </StoreProvider>
    );
    const payBtn = await screen.findByRole("button", { name: /proceed to razorpay payment/i });
    fireEvent.click(payBtn);

    expect(
      await screen.findByText("Razorpay Order Creation Failed (401): Authentication failed")
    ).toBeTruthy();
    expect(mocks.openRazorpayCheckout).not.toHaveBeenCalled();
    expect(JSON.parse(localStorage.getItem("kalamkari_woo_cart_v1") || "[]")).toHaveLength(1);
  });

  it("QA-5: Malformed server order response (no orderId) aborts cleanly", async () => {
    seedCart();
    seedLoggedInUser(true);
    mocks.createRazorpayOrderServerFn.mockResolvedValueOnce({ amount: 845000 });

    render(
      <StoreProvider>
        <CheckoutPage />
      </StoreProvider>
    );
    const payBtn = await screen.findByRole("button", { name: /proceed to razorpay payment/i });
    fireEvent.click(payBtn);

    expect(await screen.findByText("Unable to initialize payment order. Please try again.")).toBeTruthy();
    expect(mocks.openRazorpayCheckout).not.toHaveBeenCalled();
  });

  it("QA-6: User cancelling Razorpay modal preserves cart and skips verification", async () => {
    seedCart();
    seedLoggedInUser(true);
    mocks.createRazorpayOrderServerFn.mockResolvedValueOnce({
      orderId: "order_QA6",
      amount: 845000,
      keyId: "rzp_test_123"
    });
    mocks.openRazorpayCheckout.mockRejectedValueOnce(
      new Error("Payment was cancelled. Your shopping bag is intact and no funds were deducted.")
    );

    render(
      <StoreProvider>
        <CheckoutPage />
      </StoreProvider>
    );
    const payBtn = await screen.findByRole("button", { name: /proceed to razorpay payment/i });
    fireEvent.click(payBtn);

    expect(
      await screen.findByText("Payment was cancelled. Your shopping bag is intact and no funds were deducted.")
    ).toBeTruthy();
    expect(mocks.verifyRazorpayPaymentServerFn).not.toHaveBeenCalled();
    expect(JSON.parse(localStorage.getItem("kalamkari_woo_cart_v1") || "[]")).toHaveLength(1);
  });

  it("QA-7: Bank/UPI payment failure surfaces reason and skips verification", async () => {
    seedCart();
    seedLoggedInUser(true);
    mocks.createRazorpayOrderServerFn.mockResolvedValueOnce({
      orderId: "order_QA7",
      amount: 845000,
      keyId: "rzp_test_123"
    });
    mocks.openRazorpayCheckout.mockRejectedValueOnce(
      new Error("Payment Failed: Card declined by issuing bank")
    );

    render(
      <StoreProvider>
        <CheckoutPage />
      </StoreProvider>
    );
    const payBtn = await screen.findByRole("button", { name: /proceed to razorpay payment/i });
    fireEvent.click(payBtn);

    expect(await screen.findByText("Payment Failed: Card declined by issuing bank")).toBeTruthy();
    expect(mocks.verifyRazorpayPaymentServerFn).not.toHaveBeenCalled();
  });

  it("QA-8: Paid in Razorpay but WooCommerce order sync fails — surfaces payment ID and does NOT show fake confirmation", async () => {
    seedCart();
    seedLoggedInUser(true);
    mocks.createRazorpayOrderServerFn.mockResolvedValueOnce({
      orderId: "order_QA8",
      amount: 845000,
      keyId: "rzp_test_123"
    });
    mocks.openRazorpayCheckout.mockResolvedValueOnce({
      razorpay_order_id: "order_QA8",
      razorpay_payment_id: "pay_QA8_Paid",
      razorpay_signature: "sig_QA8_Valid"
    });
    mocks.verifyRazorpayPaymentServerFn.mockRejectedValueOnce(
      new Error(
        "Payment received (pay_QA8_Paid), but order sync failed: WooCommerce 500. Please contact support with your payment ID."
      )
    );

    render(
      <StoreProvider>
        <CheckoutPage />
      </StoreProvider>
    );
    const payBtn = await screen.findByRole("button", { name: /proceed to razorpay payment/i });
    fireEvent.click(payBtn);

    expect(await screen.findByText(/pay_QA8_Paid/)).toBeTruthy();
    expect(screen.queryByText("Thank You for Your Order")).toBeNull();
  });

  it("QA-9: Disables Pay button while payment is in flight to prevent double-submit", async () => {
    seedCart();
    seedLoggedInUser(true);
    let resolveOrder: (v: any) => void;
    mocks.createRazorpayOrderServerFn.mockImplementationOnce(
      () =>
        new Promise((res) => {
          resolveOrder = res;
        })
    );

    render(
      <StoreProvider>
        <CheckoutPage />
      </StoreProvider>
    );
    const payBtn = (await screen.findByRole("button", {
      name: /proceed to razorpay payment/i
    })) as HTMLButtonElement;
    fireEvent.click(payBtn);

    await waitFor(() => expect(payBtn.disabled).toBe(true));

    // Finish cleanly so no dangling promise
    mocks.openRazorpayCheckout.mockRejectedValueOnce(new Error("Cancelled"));
    resolveOrder!({ orderId: "order_QA9", amount: 845000, keyId: "rzp_test_123" });
    await screen.findByText("Cancelled");
    expect(payBtn.disabled).toBe(false);
  });
});
