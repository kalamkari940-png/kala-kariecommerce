import { createDirectWooCommerceOrderServerFn } from '@/server/payment';
import type { WooAddress, WooOrder } from '@/types/woocommerce';
import { wooOrderService } from './orders';

export interface CheckoutPayload {
  billing: WooAddress;
  shipping: WooAddress;
  payment_method: string;
  payment_method_title?: string;
  transaction_id?: string;
  total_amount?: number;
  discount_total?: number;
  shipping_total?: number;
  coupon_code?: string;
  customer_note?: string;
  customer_id?: number;
  line_items: Array<{
    product_id: number;
    quantity: number;
    name?: string;
    price?: number;
    size?: string;
    image?: string;
  }>;
}

export const wooCheckoutService = {
  async processCheckout(payload: CheckoutPayload): Promise<WooOrder> {
    const res = await createDirectWooCommerceOrderServerFn({
      data: { checkoutPayload: payload }
    });
    if (!res?.order) {
      throw new Error('Failed to create order on server.');
    }
    wooOrderService.addLocalOrder(res.order);
    return res.order as WooOrder;
  }
};
