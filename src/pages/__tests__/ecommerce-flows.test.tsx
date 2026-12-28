// @vitest-environment jsdom
import React from "react";
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { render, screen, fireEvent, waitFor, cleanup } from "@testing-library/react";
import { StoreProvider } from "@/providers/StoreProvider";
import { ShopPage } from "@/pages/Shop";
import { ProductDetailPage } from "@/pages/ProductDetail";
import { CheckoutPage } from "@/pages/CheckoutPage";
import { ContactPage } from "@/pages/ContactPage";
import { JournalPage } from "@/pages/JournalPage";
import { BestSellersCarousel } from "@/components/home/BestSellersCarousel";

const MOCK_WOO_PRODUCTS = [
  {
    id: 101,
    name: "Aaradhya Zardozi Silk Anarkali",
    slug: "aaradhya-zardozi-silk-anarkali",
    price: "8450",
    regular_price: "9950",
    images: [{ id: 1, src: "/p1.jpg" }],
    categories: [{ id: 1, name: "Customer Favourites", slug: "customer-favourites" }],
    stock_status: "instock"
  },
  {
    id: 102,
    name: "Meera Deep Velvet Heritage Lehenga",
    slug: "meera-deep-velvet-heritage-lehenga",
    price: "14200",
    regular_price: "16500",
    images: [{ id: 2, src: "/p2.jpg" }],
    categories: [{ id: 3, name: "Cinema Recreations", slug: "cinema-recreations" }],
    stock_status: "instock"
  }
];

const mocks = vi.hoisted(() => ({
  navigate: vi.fn(),
  createRazorpayOrderServerFn: vi.fn(),
  verifyRazorpayPaymentServerFn: vi.fn(),
  createDirectWooCommerceOrderServerFn: vi.fn(),
  openRazorpayCheckout: vi.fn(),
  submitContactInquiryServerFn: vi.fn(),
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
  submitContactInquiryServerFn: mocks.submitContactInquiryServerFn,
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
  adminUpdateWooOrderStatusServerFn: vi.fn()
}));

function renderWithStore(ui: React.ReactElement) {
  return render(<StoreProvider>{ui}</StoreProvider>);
}

describe("E-commerce UI flows", () => {
  afterEach(() => {
    cleanup();
  });

  beforeEach(() => {
    localStorage.clear();
    vi.clearAllMocks();
    mocks.getWooProductsServerFn.mockResolvedValue(MOCK_WOO_PRODUCTS);
  });

  it("ShopPage filters products by search query and shows empty state for no matches", async () => {
    renderWithStore(<ShopPage />);
    expect(await screen.findByText("Aaradhya Zardozi Silk Anarkali")).toBeTruthy();

    const searchInput = screen.getByPlaceholderText("Search collection...");
    fireEvent.change(searchInput, { target: { value: "Velvet" } });
    expect(screen.getByText("Meera Deep Velvet Heritage Lehenga")).toBeTruthy();
    expect(screen.queryByText("Aaradhya Zardozi Silk Anarkali")).toBeNull();

    fireEvent.change(searchInput, { target: { value: "NonExistentCoutureXYZ" } });
    expect(screen.getByText("No couture pieces match your selected filters.")).toBeTruthy();
  });

  it("ProductDetailPage shows product info, adds to bag, and handles unknown slug", async () => {
    const { unmount } = renderWithStore(<ProductDetailPage slug="aaradhya-zardozi-silk-anarkali" />);
    expect(await screen.findByRole("heading", { name: "Aaradhya Zardozi Silk Anarkali" })).toBeTruthy();

    const addBtn = screen.getByRole("button", { name: /add to shopping bag/i });
    fireEvent.click(addBtn);
    await waitFor(() => {
      const savedCart = JSON.parse(localStorage.getItem("kalamkari_woo_cart_v1") || "[]");
      expect(savedCart).toHaveLength(1);
      expect(savedCart[0].slug).toBe("aaradhya-zardozi-silk-anarkali");
    });

    unmount();
    renderWithStore(<ProductDetailPage slug="does-not-exist" />);
    expect(screen.getByText("Product Not Found")).toBeTruthy();
  });

  it("CheckoutPage completes a verified Razorpay payment flow and clears the cart", async () => {
    localStorage.setItem(
      "kalamkari_woo_cart_v1",
      JSON.stringify([{ slug: "aaradhya-zardozi-silk-anarkali", size: "M", qty: 1 }])
    );
    localStorage.setItem(
      "kalamkari_woo_user",
      JSON.stringify({
        id: 12,
        email: "ananya@example.com",
        first_name: "Ananya",
        last_name: "Ramachandran",
        billing: {
          phone: "+91 98400 12345",
          address_1: "42 Wallace Garden",
          city: "Chennai",
          state: "Tamil Nadu",
          postcode: "600006"
        }
      })
    );

    mocks.createRazorpayOrderServerFn.mockResolvedValueOnce({
      orderId: "order_Rzp123",
      amount: 845000,
      currency: "INR",
      keyId: "rzp_test_123"
    });
    mocks.openRazorpayCheckout.mockResolvedValueOnce({
      razorpay_order_id: "order_Rzp123",
      razorpay_payment_id: "pay_Rzp123",
      razorpay_signature: "sig_Rzp123"
    });
    mocks.verifyRazorpayPaymentServerFn.mockResolvedValueOnce({
      verified: true,
      orderId: 5001,
      orderNumber: "5001",
      order: {
        id: 5001,
        number: "5001",
        status: "processing",
        total: "8450"
      }
    });

    renderWithStore(<CheckoutPage />);
    const payBtn = await screen.findByRole("button", { name: /proceed to razorpay payment/i });
    fireEvent.click(payBtn);

    expect(await screen.findByText("Thank You for Your Order")).toBeTruthy();
    expect(mocks.createRazorpayOrderServerFn).toHaveBeenCalledTimes(1);
    expect(mocks.verifyRazorpayPaymentServerFn).toHaveBeenCalledTimes(1);
    await waitFor(() => {
      expect(JSON.parse(localStorage.getItem("kalamkari_woo_cart_v1") || "[]")).toEqual([]);
    });
  });

  it("CheckoutPage shows error and preserves cart when payment verification fails", async () => {
    localStorage.setItem(
      "kalamkari_woo_cart_v1",
      JSON.stringify([{ slug: "aaradhya-zardozi-silk-anarkali", size: "M", qty: 1 }])
    );
    localStorage.setItem(
      "kalamkari_woo_user",
      JSON.stringify({
        id: 12,
        email: "ananya@example.com",
        first_name: "Ananya",
        last_name: "Ramachandran",
        billing: {
          phone: "+91 98400 12345",
          address_1: "42 Wallace Garden",
          city: "Chennai",
          state: "Tamil Nadu",
          postcode: "600006"
        }
      })
    );

    mocks.createRazorpayOrderServerFn.mockResolvedValueOnce({
      orderId: "order_Rzp123",
      amount: 845000,
      currency: "INR",
      keyId: "rzp_test_123"
    });
    mocks.openRazorpayCheckout.mockResolvedValueOnce({
      razorpay_order_id: "order_Rzp123",
      razorpay_payment_id: "pay_Rzp123",
      razorpay_signature: "tampered_sig"
    });
    mocks.verifyRazorpayPaymentServerFn.mockRejectedValueOnce(
      new Error("Payment verification failed: Invalid Razorpay cryptographic signature.")
    );

    renderWithStore(<CheckoutPage />);
    const payBtn = await screen.findByRole("button", { name: /proceed to razorpay payment/i });
    fireEvent.click(payBtn);

    expect(
      await screen.findByText("Payment verification failed: Invalid Razorpay cryptographic signature.")
    ).toBeTruthy();
    expect(screen.queryByText("Thank You for Your Order")).toBeNull();
    expect(JSON.parse(localStorage.getItem("kalamkari_woo_cart_v1") || "[]")).toHaveLength(1);
  });

  it("ContactPage submits inquiry via server function and renders reference ID", async () => {
    mocks.submitContactInquiryServerFn.mockResolvedValueOnce({
      success: true,
      referenceId: "INQ-TEST01"
    });

    renderWithStore(<ContactPage />);
    fireEvent.change(screen.getByPlaceholderText("Ananya Ramachandran"), { target: { value: "Meera" } });
    fireEvent.change(screen.getByPlaceholderText("ananya@example.com"), { target: { value: "meera@example.com" } });
    fireEvent.change(screen.getByPlaceholderText("Custom Outfit Consultation / Recreation Inquiry"), {
      target: { value: "Custom Outfit Inquiry" }
    });
    fireEvent.change(
      screen.getByPlaceholderText("Tell us about the occasion, preferred dates, or custom requirements..."),
      { target: { value: "Looking for custom sizing." } }
    );

    fireEvent.click(screen.getByRole("button", { name: /send message/i }));
    expect(await screen.findByText("Message Received")).toBeTruthy();
    expect(screen.getByText(/INQ-TEST01/)).toBeTruthy();
  });

  it("JournalPage opens and closes the full story modal", () => {
    renderWithStore(<JournalPage />);
    fireEvent.click(screen.getByText("The Anatomy of a Zardozi Silk Anarkali"));
    expect(screen.getByRole("button", { name: "Close story" })).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Close story" }));
    expect(screen.queryByRole("button", { name: "Close story" })).toBeNull();
  });

  it("BestSellersCarousel renders image-only slider controls, pagination dots, and navigates slides without prices", () => {
    const sampleImages = [
      { src: "/a.jpg", alt: "Look One" },
      { src: "/b.jpg", alt: "Look Two" }
    ];
    Element.prototype.scrollTo = vi.fn();
    renderWithStore(<BestSellersCarousel images={sampleImages} />);
    expect(screen.getByText("Best Sellers")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Next best seller" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Previous best seller" })).toBeTruthy();
    expect(screen.queryByText(/₹/)).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Next best seller" }));
    expect(Element.prototype.scrollTo).toHaveBeenCalled();
  });
});
