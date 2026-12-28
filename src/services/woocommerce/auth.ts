import { loginWooCustomerServerFn, registerWooCustomerServerFn } from '@/server/woocommerce';
import type { WooCustomer } from '@/types/woocommerce';
import { getStorageItem, setStorageItem, removeStorageItem } from '@/utils/storage';

const TOKEN_KEY = 'kalamkari_woo_jwt';
const USER_KEY = 'kalamkari_woo_user';

export const wooAuthService = {
  getStoredToken(): string | null {
    return getStorageItem(TOKEN_KEY);
  },

  getStoredUser(): WooCustomer | null {
    const raw = getStorageItem(USER_KEY);
    if (!raw) return null;
    try {
      return JSON.parse(raw);
    } catch {
      return null;
    }
  },

  async login(usernameOrEmail: string, password: string): Promise<{ token: string; user: WooCustomer }> {
    const res = await loginWooCustomerServerFn({
      data: { username: usernameOrEmail, password }
    });
    setStorageItem(TOKEN_KEY, res.token);
    setStorageItem(USER_KEY, JSON.stringify(res.user));
    return res;
  },

  async register(data: { email: string; password: string; first_name?: string; last_name?: string }): Promise<WooCustomer> {
    const newCustomer = await registerWooCustomerServerFn({ data });
    setStorageItem(USER_KEY, JSON.stringify(newCustomer));
    return newCustomer;
  },

  logout() {
    removeStorageItem(TOKEN_KEY);
    removeStorageItem(USER_KEY);
    removeStorageItem('woo_store_nonce');
  }
};
