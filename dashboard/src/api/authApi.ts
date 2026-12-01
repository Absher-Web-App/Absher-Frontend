import { apiClient } from './client'
import type { AuthResponse, LoginRequest, UserResponse } from './types'


export async function loginRequest(body: LoginRequest): Promise<AuthResponse> {
  const { data } = await apiClient.post<AuthResponse>('/auth/login', body)
  return data
}


export async function logoutRequest(): Promise<void> {
  await apiClient.post('/auth/logout')
}

/** GET /users/me. Used to restore the user after a silent refresh. */
export async function getMeRequest(): Promise<UserResponse> {
  const { data } = await apiClient.get<UserResponse>('/users/me')
  return data
}