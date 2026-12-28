import { getWooCustomerProfileServerFn, updateWooCustomerAddressServerFn } from '@/server/woocommerce';
import type { WooAddress, WooCustomer } from '@/types/woocommerce';
import { getStorageItem, setStorageItem } from '@/utils/storage';

export const wooCustomerService = {
  async getCustomerProfile(id: number | string): Promise<WooCustomer | null> {
    try {
      return await getWooCustomerProfileServerFn({ data: { customerId: id } });
    } catch (err) {
      console.warn(`WooCommerce getCustomerProfile ID ${id} failed:`, err);
      const raw = getStorageItem('kalamkari_woo_user');
      if (!raw) return null;
      try {
        return JSON.parse(raw);
      } catch {
        return null;
      }
    }
  },

  async updateCustomerAddress(
    id: number | string,
    address: { billing?: WooAddress; shipping?: WooAddress }
  ): Promise<WooCustomer | null> {
    const updated = await updateWooCustomerAddressServerFn({
      data: { customerId: id, billing: address.billing, shipping: address.shipping }
    });
    if (updated) {
      setStorageItem('kalamkari_woo_user', JSON.stringify(updated));
    }
    return updated;
  }
};
