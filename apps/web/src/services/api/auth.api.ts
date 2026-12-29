import type {
  ApiResponse,
  AuthSession,
  UserProfile,
} from '@utms/shared-types';
import { apiClient } from './client';
import { API_ENDPOINTS } from './endpoints';

export const realAuthApi = {
  async login(payload: { identifier: string; password: string }) {
    const res = await apiClient.post<ApiResponse<AuthSession>>(API_ENDPOINTS.auth.login, payload);
    return res.data.data;
  },
  async registerVendor(payload: Record<string, unknown>) {
    const res = await apiClient.post<ApiResponse<{ userId: string; status: string; message: string }>>(
      API_ENDPOINTS.auth.registerVendor,
      payload,
    );
    return res.data.data;
  },
  async logout() {
    await apiClient.post(API_ENDPOINTS.auth.logout);
  },
  async forgotPassword(email: string) {
    const res = await apiClient.post<ApiResponse<{ message: string }>>(
      API_ENDPOINTS.auth.forgotPassword,
      { email },
    );
    return res.data.data;
  },
  async resetPassword(payload: { token: string; password: string }) {
    const res = await apiClient.post<ApiResponse<{ message: string }>>(
      API_ENDPOINTS.auth.resetPassword,
      payload,
    );
    return res.data.data;
  },
  async changePassword(payload: { currentPassword: string; newPassword: string }) {
    const res = await apiClient.post<ApiResponse<{ message: string }>>(
      API_ENDPOINTS.auth.changePassword,
      payload,
    );
    return res.data.data;
  },
  async getMe() {
    const res = await apiClient.get<ApiResponse<UserProfile>>(API_ENDPOINTS.auth.me);
    return res.data.data;
  },
  async updateProfile(payload: Partial<Pick<UserProfile, 'firstName' | 'lastName' | 'phone' | 'jobTitle'>>) {
    const res = await apiClient.patch<ApiResponse<UserProfile>>(API_ENDPOINTS.auth.me, payload);
    return res.data.data;
  },
};
