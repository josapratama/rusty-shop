import api from "./api";
import type { ApiResponse } from "../types";

export const aiService = {
  askAssistant: (message: string, product_slug?: string) =>
    api.post<ApiResponse<{ reply: string }>>("/ai/assistant", {
      message,
      product_slug,
    }),

  summarizeReviews: (productId: string) =>
    api.get<ApiResponse<{ summary: string | null; review_count: number }>>(
      `/products/${productId}/reviews/summary`
    ),
};
