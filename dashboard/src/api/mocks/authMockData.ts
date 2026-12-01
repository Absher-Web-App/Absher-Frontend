
import type {
  UserResponse,
  AuthResponse,
  AccessTokenResponse,
  LoginRequest,
} from '../types'

export const mockAdmin = {
  id: 'admin-001',
  fullName: 'Rahaf Admin',
  email: 'admin@absher.test',
  phone: '+963 999 123 456',
  role: 'admin',
  city: 'Damascus',
  avatarUrl: null,
  isSuspended: false,
  createdAt: '2026-01-15T10:00:00.000Z',
} satisfies UserResponse

export const mockLoginResponse = {
  user: mockAdmin,
  accessToken: 'mock-access-token-123',
  expiresIn: 3600,
} satisfies AuthResponse

export const mockRefreshResponse = {
  accessToken: 'mock-access-token-refreshed-456',
  expiresIn: 3600,
} satisfies AccessTokenResponse

export const mockCredentials = {
  email: 'admin@absher.test',
  password: 'Admin123!',
} satisfies LoginRequest
