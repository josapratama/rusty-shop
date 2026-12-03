import api from "./api";
import type { ApiResponse, DashboardStats, SalesReport } from "../types";

export const adminService = {
  getDashboard: () => api.get<ApiResponse<DashboardStats>>("/admin/dashboard"),

  getReports: () => api.get<ApiResponse<SalesReport>>("/admin/reports"),

  generateDescription: (payload: {
    name: string;
    category?: string;
    existing_description?: string;
  }) =>
    api.post<ApiResponse<{ description: string }>>(
      "/admin/ai/generate-description",
      payload
    ),
};
