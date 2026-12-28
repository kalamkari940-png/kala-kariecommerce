import { adminUpdateWooOrderStatusServerFn, getWooCustomerOrdersServerFn } from '@/server/woocommerce';
import { seedOrders } from '@/constants/seedCatalog';
import type { WooOrder } from '@/types/woocommerce';
import { getStorageItem, setStorageItem } from '@/utils/storage';

const ORDERS_STORAGE_KEY = 'kalamkari_woo_orders_v1';

function getStoredOrders(): any[] {
  const raw = getStorageItem(ORDERS_STORAGE_KEY);
  if (raw) {
    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    } catch {}
  }
  return [...seedOrders];
}

let localOrders: any[] = getStoredOrders();

export const wooOrderService = {
  getLocalOrders(): any[] {
    return localOrders;
  },

  addLocalOrder(order: any) {
    localOrders = [order, ...localOrders];
    setStorageItem(ORDERS_STORAGE_KEY, JSON.stringify(localOrders));
  },

  async getCustomerOrders(customerId?: number | string): Promise<any[]> {
    if (customerId) {
      try {
        const orders = await getWooCustomerOrdersServerFn({ data: { customerId } });
        if (orders && Array.isArray(orders)) {
          return orders;
        }
      } catch (err) {
        console.warn('WooCommerce getCustomerOrders failed:', err);
      }
    }

    return localOrders;
  },

  async updateOrderStatus(id: string | number, status: string, adminPassword: string): Promise<boolean> {
    await adminUpdateWooOrderStatusServerFn({ data: { adminPassword, id, status } });
    localOrders = localOrders.map(o => (String(o.id) === String(id) || o.number === id) ? { ...o, status } : o);
    setStorageItem(ORDERS_STORAGE_KEY, JSON.stringify(localOrders));
    return true;
  }
};
