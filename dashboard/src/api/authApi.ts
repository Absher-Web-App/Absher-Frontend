import { apiClient } from './client'
import type { AccessTokenResponse, AuthResponse, LoginRequest, UserResponse } from './types'
import { realOrMock } from './fallback'
import {
  mockAdmin,
  mockCredentials,
  mockLoginResponse,
  mockRefreshResponse,
} from './mocks/authMockData'
import { ApiError } from './errors'

export async function loginRequest(body: LoginRequest): Promise<AuthResponse> {
  return realOrMock(
    async () => {
      const { data } = await apiClient.post<AuthResponse>('/auth/login', body, { timeout: 8000 })
      return data
    },
    () => {
      if (body.email !== mockCredentials.email || body.password !== mockCredentials.password) {
        throw new ApiError(401, 'UNAUTHORIZED', 'البريد الإلكتروني أو كلمة السر غير صحيحة')
      }
      return mockLoginResponse
    },
    { fallbackOn404: true },
  )
}

export async function logoutRequest(): Promise<void> {
  await realOrMock(
    async () => {
      await apiClient.post('/auth/logout', undefined, { timeout: 8000 })
    },
    () => undefined,
    { fallbackOn404: true },
  )
}

export async function getMeRequest(): Promise<UserResponse> {
  return realOrMock(
    async () => {
      const { data } = await apiClient.get<UserResponse>('/users/me', { timeout: 8000 })
      return data
    },
    () => mockAdmin,
    { fallbackOn404: true },
  )
}

export async function refreshRequest(): Promise<AccessTokenResponse> {
  return realOrMock(
    async () => {
      const { data } = await apiClient.post<AccessTokenResponse>('/auth/refresh', undefined, { timeout: 8000 })
      return data
    },
    () => mockRefreshResponse,
    { fallbackOn404: true },
  )
}