// @vitest-environment jsdom
import React from "react";
import { describe, it, expect, beforeEach, vi } from "vitest";
import { renderHook, act, waitFor } from "@testing-library/react";
import { StoreProvider } from "../StoreProvider";
import { useStore } from "@/hooks/useStore";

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
    id: 106,
    name: "Vaishnavi Handloom Daily Wear Tunic",
    slug: "vaishnavi-handloom-daily-wear-tunic",
    price: "950",
    regular_price: "1250",
    images: [{ id: 2, src: "/p6.jpg" }],
    categories: [{ id: 4, name: "Under 990", slug: "under-990" }],
    stock_status: "instock"
  }
];

const mocks = vi.hoisted(() => ({
  getWooProductsServerFn: vi.fn(),
  verifyAdminPasswordServerFn: vi.fn(),
  loginWooCustomerServerFn: vi.fn(),
  registerWooCustomerServerFn: vi.fn(),
  getWooCustomerOrdersServerFn: vi.fn().mockResolvedValue([])
}));

vi.mock("@/server/woocommerce", () => ({
  getWooProductsServerFn: mocks.getWooProductsServerFn,
  verifyAdminPasswordServerFn: mocks.verifyAdminPasswordServerFn,
  loginWooCustomerServerFn: mocks.loginWooCustomerServerFn,
  registerWooCustomerServerFn: mocks.registerWooCustomerServerFn,
  getWooCustomerOrdersServerFn: mocks.getWooCustomerOrdersServerFn,
  getWooProductBySlugServerFn: vi.fn().mockResolvedValue(null),
  getWooCategoriesServerFn: vi.fn().mockResolvedValue([]),
  getWooReviewsServerFn: vi.fn().mockResolvedValue([]),
  createWooReviewServerFn: vi.fn(),
  getWooCustomerProfileServerFn: vi.fn().mockResolvedValue(null),
  updateWooCustomerAddressServerFn: vi.fn(),
  adminCreateWooProductServerFn: vi.fn(),
  adminUpdateWooProductServerFn: vi.fn(),
  adminDeleteWooProductServerFn: vi.fn(),
  adminUpdateWooOrderStatusServerFn: vi.fn(),
  submitContactInquiryServerFn: vi.fn()
}));

function wrapper({ children }: { children: React.ReactNode }) {
  return <StoreProvider>{children}</StoreProvider>;
}

function useTypedStore(): any {
  return useStore();
}

describe("StoreProvider e-commerce state & operations", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.clearAllMocks();
    mocks.getWooProductsServerFn.mockResolvedValue(MOCK_WOO_PRODUCTS);
  });

  it("hydrates seed products and manages cart add, variant separation, qty clamping, remove, and clear", async () => {
    const { result } = renderHook(() => useTypedStore(), { wrapper });

    await waitFor(() => expect(result.current.products.length).toBeGreaterThan(0));
    const firstProduct = result.current.products[0];
    expect(result.current.cartCount).toBe(0);

    await act(async () => {
      await result.current.addToCart(firstProduct.slug, "M", 1);
    });
    expect(result.current.cartCount).toBe(1);
    expect(result.current.isCartDrawerOpen).toBe(true);

    // Same product + same size increments qty
    await act(async () => {
      await result.current.addToCart(firstProduct.slug, "M", 2, false);
    });
    expect(result.current.cartCount).toBe(3);
    expect(result.current.cart).toHaveLength(1);

    // Same product + different size adds separate line item
    await act(async () => {
      await result.current.addToCart(firstProduct.slug, "L", 1, false);
    });
    expect(result.current.cartCount).toBe(4);
    expect(result.current.cart).toHaveLength(2);

    // Clamp qty to minimum 1
    await act(async () => {
      await result.current.setQty(firstProduct.slug, "M", 0);
    });
    expect(result.current.cart.find((i: any) => i.size === "M")?.qty).toBe(1);

    // Remove specific size
    await act(async () => {
      await result.current.removeFromCart(firstProduct.slug, "M");
    });
    expect(result.current.cart).toHaveLength(1);
    expect(result.current.cart[0].size).toBe("L");

    // Clear cart
    act(() => {
      result.current.clearCart();
    });
    expect(result.current.cartCount).toBe(0);
    expect(result.current.subtotal).toBe(0);
  });

  it("applies valid coupons, rejects invalid coupons, and computes free shipping threshold", async () => {
    const { result } = renderHook(() => useTypedStore(), { wrapper });
    await waitFor(() => expect(result.current.products.length).toBeGreaterThan(0));

    // Product 104 or 106 under 4999 if available, otherwise find cheapest product
    const cheap = [...result.current.products]
      .filter((p: any) => !p.freeShipping)
      .sort((a: any, b: any) => a.price - b.price)[0];

    await act(async () => {
      await result.current.addToCart(cheap.slug, "M", 1, false);
    });

    if (cheap.price <= 4999) {
      expect(result.current.shippingCost).toBe(70);
    }

    let couponRes: any;
    act(() => {
      couponRes = result.current.applyCouponCode("INVALID_CODE");
    });
    expect(couponRes.success).toBe(false);
    expect(result.current.appliedCoupon).toBeNull();

    act(() => {
      couponRes = result.current.applyCouponCode("royal10");
    });
    expect(couponRes.success).toBe(true);
    expect(result.current.appliedCoupon?.code).toBe("ROYAL10");
    expect(result.current.discountAmount).toBe(Math.round(cheap.price * 0.1));

    act(() => {
      result.current.removeCoupon();
    });
    expect(result.current.appliedCoupon).toBeNull();
    expect(result.current.discountAmount).toBe(0);
  });

  it("toggles wishlist items and persists state", async () => {
    const { result } = renderHook(() => useTypedStore(), { wrapper });
    await waitFor(() => expect(result.current.products.length).toBeGreaterThan(0));
    const slug = result.current.products[0].slug;

    act(() => {
      result.current.toggleWishlist(slug);
    });
    expect(result.current.isWishlisted(slug)).toBe(true);
    expect(result.current.wishlistCount).toBe(1);

    act(() => {
      result.current.toggleWishlist(slug);
    });
    expect(result.current.isWishlisted(slug)).toBe(false);
    expect(result.current.wishlistCount).toBe(0);
  });

  it("handles customer login, failed login errors, and logout", async () => {
    const { result } = renderHook(() => useTypedStore(), { wrapper });

    mocks.loginWooCustomerServerFn.mockRejectedValueOnce(new Error("Invalid email or password."));
    await expect(
      act(async () => {
        await result.current.loginUser("bad@example.com", "wrong");
      })
    ).rejects.toThrow("Invalid email or password.");
    expect(result.current.user).toBeNull();

    mocks.loginWooCustomerServerFn.mockResolvedValueOnce({
      token: "jwt_123",
      user: { id: 42, email: "ananya@example.com", first_name: "Ananya", last_name: "R" }
    });
    mocks.getWooCustomerOrdersServerFn.mockResolvedValueOnce([{ id: 701, number: "701", status: "processing" }]);

    await act(async () => {
      await result.current.loginUser("ananya@example.com", "secret");
    });
    expect(result.current.user?.email).toBe("ananya@example.com");
    expect(result.current.orders[0].id).toBe(701);

    act(() => {
      result.current.logoutUser();
    });
    expect(result.current.user).toBeNull();
  });

  it("verifies admin unlock and lock via server function", async () => {
    const { result } = renderHook(() => useTypedStore(), { wrapper });

    mocks.verifyAdminPasswordServerFn.mockResolvedValueOnce({ valid: false });
    let ok = true;
    await act(async () => {
      ok = await result.current.unlockAdmin("wrong");
    });
    expect(ok).toBe(false);
    expect(result.current.adminUnlocked).toBe(false);

    mocks.verifyAdminPasswordServerFn.mockResolvedValueOnce({ valid: true });
    await act(async () => {
      ok = await result.current.unlockAdmin("correct");
    });
    expect(ok).toBe(true);
    expect(result.current.adminUnlocked).toBe(true);

    act(() => {
      result.current.lockAdmin();
    });
    expect(result.current.adminUnlocked).toBe(false);
  });
});
