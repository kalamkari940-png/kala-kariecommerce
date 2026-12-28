import { describe, expect, it } from "vitest";
import {
  calculateOrderTotals,
  FREE_SHIPPING_THRESHOLD,
  STANDARD_SHIPPING_FEE,
  validateCoupon
} from "../pricing";

describe("pricing & coupon calculations", () => {
  it("validates known coupons case-insensitively and rejects unknown codes", () => {
    expect(validateCoupon(" kalam5 ")?.discountPct).toBe(5);
    expect(validateCoupon("ROYAL10")?.discountPct).toBe(10);
    expect(validateCoupon("INVALID")).toBeNull();
    expect(validateCoupon("")).toBeNull();
  });

  it("charges standard shipping at or below the free-shipping threshold", () => {
    const totals = calculateOrderTotals([{ unitPrice: FREE_SHIPPING_THRESHOLD, quantity: 1 }]);
    expect(totals.subtotal).toBe(FREE_SHIPPING_THRESHOLD);
    expect(totals.shippingCost).toBe(STANDARD_SHIPPING_FEE);
    expect(totals.grandTotal).toBe(FREE_SHIPPING_THRESHOLD + STANDARD_SHIPPING_FEE);
  });

  it("grants free shipping above the threshold and applies percentage discount", () => {
    const totals = calculateOrderTotals([{ unitPrice: 8450, quantity: 1 }], "KALAM5");
    expect(totals.subtotal).toBe(8450);
    expect(totals.discountAmount).toBe(Math.round(8450 * 0.05));
    expect(totals.shippingCost).toBe(0);
    expect(totals.grandTotal).toBe(8450 - Math.round(8450 * 0.05));
    expect(totals.appliedCoupon?.code).toBe("KALAM5");
  });

  it("returns zero shipping and zero total for an empty cart", () => {
    const totals = calculateOrderTotals([], "ROYAL10");
    expect(totals.subtotal).toBe(0);
    expect(totals.discountAmount).toBe(0);
    expect(totals.shippingCost).toBe(0);
    expect(totals.grandTotal).toBe(0);
  });

  it("charges exact ₹1 with zero shipping when item has freeShipping", () => {
    const totals = calculateOrderTotals([{ unitPrice: 1, quantity: 1, freeShipping: true }]);
    expect(totals.subtotal).toBe(1);
    expect(totals.shippingCost).toBe(0);
    expect(totals.grandTotal).toBe(1);
  });
});
