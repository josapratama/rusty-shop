import api from "./api";
import type {
  ApiResponse,
  AuthResponse,
  LoginRequest,
  RegisterRequest,
  User,
} from "../types";

export interface AuthHubConfig {
  enabled: boolean;
  authorize_url: string;
  client_id: string;
}

export const authService = {
  register: (data: RegisterRequest) =>
    api.post<ApiResponse<AuthResponse>>("/auth/register", data),

  login: (data: LoginRequest) =>
    api.post<ApiResponse<AuthResponse>>("/auth/login", data),

  me: () => api.get<ApiResponse<User>>("/auth/me"),

  getAuthHubConfig: () =>
    api.get<ApiResponse<AuthHubConfig>>("/auth/authhub/config"),

  authHubCallback: (code: string, redirect_uri: string) =>
    api.post<ApiResponse<AuthResponse>>("/auth/authhub/callback", {
      code,
      redirect_uri,
    }),
};
