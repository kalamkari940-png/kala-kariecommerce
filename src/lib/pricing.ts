export interface CouponDefinition {
  code: string;
  discountPct: number;
  description: string;
}

export const FREE_SHIPPING_THRESHOLD = 4999;
export const STANDARD_SHIPPING_FEE = 70;

export const AVAILABLE_COUPONS: Record<string, CouponDefinition> = {
  KALAM5: { code: "KALAM5", discountPct: 5, description: "5% First Order Privilege" },
  KALAMKARI5: { code: "KALAMKARI5", discountPct: 5, description: "5% First Order Privilege" },
  ROYAL10: { code: "ROYAL10", discountPct: 10, description: "10% Festive Privilege" },
  FESTIVE10: { code: "FESTIVE10", discountPct: 10, description: "10% Festive Privilege" }
};

export function validateCoupon(rawCode?: string | null): CouponDefinition | null {
  const clean = (rawCode || "").trim().toUpperCase();
  if (!clean) return null;
  return AVAILABLE_COUPONS[clean] || null;
}

export interface PricedLineItem {
  unitPrice: number;
  quantity: number;
  freeShipping?: boolean;
}

export interface OrderTotals {
  subtotal: number;
  discountAmount: number;
  shippingCost: number;
  grandTotal: number;
  appliedCoupon: CouponDefinition | null;
}

export function calculateOrderTotals(
  items: PricedLineItem[],
  couponCode?: string | null
): OrderTotals {
  const subtotal = items.reduce(
    (sum, item) => sum + Math.max(0, Number(item.unitPrice) || 0) * Math.max(0, Math.floor(Number(item.quantity) || 0)),
    0
  );
  const appliedCoupon = validateCoupon(couponCode);
  const discountAmount = appliedCoupon
    ? Math.round((subtotal * appliedCoupon.discountPct) / 100)
    : 0;
  const allFreeShipping = items.length > 0 && items.every((item) => Boolean(item.freeShipping));
  const shippingCost =
    subtotal > FREE_SHIPPING_THRESHOLD || subtotal === 0 || allFreeShipping
      ? 0
      : STANDARD_SHIPPING_FEE;
  const grandTotal = Math.max(0, subtotal - discountAmount + shippingCost);

  return {
    subtotal,
    discountAmount,
    shippingCost,
    grandTotal,
    appliedCoupon
  };
}
