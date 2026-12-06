import { apiClient } from './client'
import type { AuthResponse, LoginRequest, UserResponse } from './types'
import i18n from '../i18n'
import { ApiError } from './errors'

export async function loginRequest(body: LoginRequest): Promise<AuthResponse> {
  if (__DASHBOARD_DEMO__) {
    const { mockCredentials, mockLoginResponse } = await import('./mocks/authMockData')
    if (body.email !== mockCredentials.email || body.password !== mockCredentials.password) {
      throw new ApiError(401, 'UNAUTHORIZED', i18n.t('errors.invalidCredentials'))
    }
    return mockLoginResponse
  }
  const { data } = await apiClient.post<AuthResponse>('/auth/login', body, { timeout: 8000 })
  return data
}

export async function logoutRequest(): Promise<void> {
  if (__DASHBOARD_DEMO__) return
  await apiClient.post('/auth/logout', undefined, { timeout: 8000 })
}

export async function getMeRequest(): Promise<UserResponse> {
  if (__DASHBOARD_DEMO__) return (await import('./mocks/authMockData')).mockAdmin
  const { data } = await apiClient.get<UserResponse>('/users/me', { timeout: 8000 })
  return data
}
