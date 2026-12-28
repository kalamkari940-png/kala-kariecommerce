import { getWooCategoriesServerFn } from '@/server/woocommerce';
import { seedCategories } from '@/constants/seedCatalog';
import type { WooCategory } from '@/types/woocommerce';

export const wooCategoryService = {
  async getCategories(): Promise<WooCategory[]> {
    try {
      const cats = await getWooCategoriesServerFn();
      if (cats && Array.isArray(cats) && cats.length > 0) {
        return cats;
      }
    } catch (err) {
      console.warn('WooCommerce getCategories failed, utilizing seed categories:', err);
    }

    return seedCategories as unknown as WooCategory[];
  }
};
