import axios, { AxiosError, type AxiosInstance, type InternalAxiosRequestConfig } from 'axios';
import type { ApiErrorBody, ApiErrorResponse } from '@utms/shared-types';
import { env } from '@/config/env';

const ACCESS_TOKEN_KEY = 'utms_access_token';
const REFRESH_TOKEN_KEY = 'utms_refresh_token';
const SESSION_EXPIRED_EVENT = 'utms:session-expired';

export class ApiClientError extends Error {
  public readonly code: string;
  public readonly statusCode: number;
  public readonly details?: Record<string, string[]>;
  public readonly isNetworkError: boolean;

  constructor(params: {
    message: string;
    code: string;
    statusCode: number;
    details?: Record<string, string[]>;
    isNetworkError?: boolean;
  }) {
    super(params.message);
    this.name = 'ApiClientError';
    this.code = params.code;
    this.statusCode = params.statusCode;
    this.details = params.details;
    this.isNetworkError = Boolean(params.isNetworkError);
  }
}

export function getStoredAccessToken(): string | null {
  try {
    return sessionStorage.getItem(ACCESS_TOKEN_KEY) || localStorage.getItem(ACCESS_TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setStoredTokens(accessToken: string, refreshToken?: string, persist = true): void {
  try {
    const store = persist ? localStorage : sessionStorage;
    store.setItem(ACCESS_TOKEN_KEY, accessToken);
    if (refreshToken) store.setItem(REFRESH_TOKEN_KEY, refreshToken);
  } catch {
    // Ignore storage quota errors
  }
}

export function clearStoredTokens(): void {
  try {
    localStorage.removeItem(ACCESS_TOKEN_KEY);
    localStorage.removeItem(REFRESH_TOKEN_KEY);
    sessionStorage.removeItem(ACCESS_TOKEN_KEY);
    sessionStorage.removeItem(REFRESH_TOKEN_KEY);
  } catch {
    // Ignore
  }
}

export function onSessionExpired(callback: () => void): () => void {
  const handler = () => callback();
  window.addEventListener(SESSION_EXPIRED_EVENT, handler);
  return () => window.removeEventListener(SESSION_EXPIRED_EVENT, handler);
}

export function emitSessionExpired(): void {
  clearStoredTokens();
  window.dispatchEvent(new CustomEvent(SESSION_EXPIRED_EVENT));
}

export function normalizeAxiosError(error: unknown): ApiClientError {
  if (error instanceof ApiClientError) return error;

  if (axios.isAxiosError(error)) {
    const axiosErr = error as AxiosError<ApiErrorResponse>;
    if (!axiosErr.response) {
      return new ApiClientError({
        message: 'Unable to reach the procurement API server. Please check your network connection.',
        code: 'NETWORK_ERROR',
        statusCode: 0,
        isNetworkError: true,
      });
    }

    const status = axiosErr.response.status;
    const body: Partial<ApiErrorBody> | undefined = axiosErr.response.data?.error;
    return new ApiClientError({
      message: body?.message || axiosErr.message || 'Request failed.',
      code: body?.code || `HTTP_${status}`,
      statusCode: status,
      details: body?.details,
    });
  }

  return new ApiClientError({
    message: error instanceof Error ? error.message : 'An unexpected error occurred.',
    code: 'UNKNOWN_ERROR',
    statusCode: 500,
  });
}

export const apiClient: AxiosInstance = axios.create({
  baseURL: env.apiBaseUrl,
  timeout: 20000,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
});

apiClient.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  const token = getStoredAccessToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  (error: AxiosError<ApiErrorResponse>) => {
    const normalized = normalizeAxiosError(error);
    if (normalized.statusCode === 401 && !error.config?.url?.includes('/auth/login')) {
      emitSessionExpired();
    }
    return Promise.reject(normalized);
  },
);
