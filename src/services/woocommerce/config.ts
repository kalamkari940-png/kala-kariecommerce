import { getStorageItem, setStorageItem } from '@/utils/storage';

const getWooUrl = () => {
  const envUrl = import.meta.env.VITE_WOOCOMMERCE_URL || '';
  if (!envUrl) return '';
  if (!/^https?:\/\//i.test(envUrl)) {
    return `https://${envUrl}`.replace(/\/$/, '');
  }
  return envUrl.replace(/\/$/, '');
};

export const WOO_URL = getWooUrl();
export const isWooConfigured = Boolean(WOO_URL);

export async function wooStoreFetch<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  if (!WOO_URL) {
    throw new Error('WooCommerce Store API URL not configured.');
  }

  const cleanEndpoint = endpoint.replace(/^\//, '');
  const url = `${WOO_URL}/wp-json/wc/store/v1/${cleanEndpoint}`;
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((options.headers as Record<string, string>) || {})
  };

  const nonce = getStorageItem('woo_store_nonce');
  if (nonce) {
    headers['Nonce'] = nonce;
  }

  const res = await fetch(url, { credentials: 'omit', ...options, headers });
  const storeNonce = res.headers.get('Nonce');
  if (storeNonce) {
    setStorageItem('woo_store_nonce', storeNonce);
  }

  if (!res.ok) {
    const errText = await res.text();
    let parsedErr = errText;
    try {
      const errJson = JSON.parse(errText);
      if (errJson.message) parsedErr = errJson.message;
    } catch {}
    throw new Error(`WooCommerce Store API Error (${res.status}): ${parsedErr}`);
  }

  return res.json() as Promise<T>;
}
