import { createWooReviewServerFn, getWooReviewsServerFn } from '@/server/woocommerce';
import type { WooReview } from '@/types/woocommerce';

export const wooReviewService = {
  async getProductReviews(productId: number): Promise<WooReview[]> {
    try {
      return await getWooReviewsServerFn({ data: { productId } });
    } catch (err) {
      console.warn(`WooCommerce getProductReviews for ${productId} failed:`, err);
      return [];
    }
  },

  async createReview(
    productId: number,
    review: string,
    rating: number,
    reviewer: string,
    reviewer_email: string
  ): Promise<WooReview> {
    return createWooReviewServerFn({
      data: { productId, review, rating, reviewer, reviewer_email }
    });
  }
};
