import i18n from '../../i18n'
import { ApiError } from '../errors'
import type {
  AdminOverviewResponse,
  ListProviderVerificationsData,
  AdminPostItemResponse,
  AdminStatus,
  AdminUserItemResponse,
  CategoryResponse,
  ModerationItemResponse,
  PaginatedAdminPostsResponse,
  PaginatedAdminUsersResponse,
  PaginatedModerationResponse,
  PaginatedProviderVerificationsResponse,
  PostResponse,
  ProviderVerificationItemResponse,
  ReviewProviderVerificationRequest,
  SuspendUserRequest,
  UpdateCategoryRequest,
  UpdateModerationStatusRequest,
  UserResponse,
  CreateCategoryRequest,
} from '../types'

export interface DashboardMockState {
  users: AdminUserItemResponse[]
  posts: AdminPostItemResponse[]
  verifications: ProviderVerificationItemResponse[]
  moderation: ModerationItemResponse[]
  categories: CategoryResponse[]
}

const STORAGE_KEY = 'absher-dashboard-mock-data-v1'

const initialCategories: CategoryResponse[] = [
  { id: 'cat-cleaning', nameAr: 'غسيل سيارة', nameEn: 'Car Washing', slug: 'car-washing', iconName: 'car', isActive: true },
  { id: 'cat-shopping', nameAr: 'تسوق', nameEn: 'Shopping', slug: 'shopping', iconName: 'shopping-bag', isActive: true },
  { id: 'cat-delivery', nameAr: 'توصيل', nameEn: 'Delivery', slug: 'delivery', iconName: 'package', isActive: true },
  { id: 'cat-pickup', nameAr: 'استلام', nameEn: 'Pickup', slug: 'pickup', iconName: 'hand-package', isActive: true },
  { id: 'cat-waiting', nameAr: 'انتظار', nameEn: 'Waiting', slug: 'waiting', iconName: 'clock', isActive: true },
]

const initialUsers: AdminUserItemResponse[] = [
  { id: 'user-admin', fullName: 'Sarah Admin', email: 'admin@absher.test', phone: '+966500000001', role: 'admin', city: 'Riyadh', isSuspended: false, createdAt: '2026-01-05T09:00:00Z' },
  { id: 'user-client-1', fullName: 'Mohammed Al-Qahtani', email: 'mohammed@example.com', phone: '+966500000101', role: 'client', city: 'Riyadh', isSuspended: false, createdAt: '2026-10-12T08:30:00Z' },
  { id: 'user-client-2', fullName: 'Nora Abdullah', email: 'nora@example.com', phone: '+966500000102', role: 'client', city: 'Jeddah', isSuspended: false, createdAt: '2026-10-18T11:15:00Z' },
  { id: 'user-provider-1', fullName: 'Fahad Saleh', email: 'fahad@example.com', phone: '+966500000201', role: 'provider', city: 'Riyadh', isSuspended: false, verificationStatus: 'verified', avgRating: 4.8, completedJobsCount: 42, createdAt: '2026-08-21T10:00:00Z' },
  { id: 'user-provider-2', fullName: 'Layla Hassan', email: 'layla@example.com', phone: '+966500000202', role: 'provider', city: 'Dammam', isSuspended: true, verificationStatus: 'pending', avgRating: 4.3, completedJobsCount: 18, createdAt: '2026-09-02T14:20:00Z' },
]

const initialPosts: AdminPostItemResponse[] = [
  { id: 'post-1', clientId: 'user-client-1', clientName: 'Mohammed Al-Qahtani', assignedProviderId: 'user-provider-1', assignedProviderName: 'Fahad Saleh', category: initialCategories[0], description: 'Interior and exterior car wash before a family trip.', city: 'Riyadh', area: 'Al Malqa', maxPrice: 180, timingType: 'scheduled', status: 'in_progress', isExpired: false, offersCount: 3, createdAt: '2026-11-28T10:30:00Z' },
  { id: 'post-2', clientId: 'user-client-2', clientName: 'Nora Abdullah', category: initialCategories[1], description: 'Pick up groceries and deliver them to my apartment.', city: 'Jeddah', area: 'Al Zahra', maxPrice: 90, timingType: 'asap', status: 'open', isExpired: false, offersCount: 2, createdAt: '2026-11-27T15:10:00Z' },
  { id: 'post-3', clientId: 'user-client-1', clientName: 'Mohammed Al-Qahtani', assignedProviderId: 'user-provider-1', assignedProviderName: 'Fahad Saleh', category: initialCategories[2], description: 'Deliver a parcel to the north side of the city.', city: 'Riyadh', area: 'Al Yasmin', maxPrice: 120, timingType: 'scheduled', status: 'completed', isExpired: false, offersCount: 1, createdAt: '2026-11-20T09:45:00Z' },
  { id: 'post-4', clientId: 'user-client-2', clientName: 'Nora Abdullah', category: initialCategories[3], description: 'Collect a document from the clinic reception.', city: 'Jeddah', area: 'Al Hamra', maxPrice: 70, timingType: 'asap', status: 'cancelled', isExpired: false, offersCount: 0, createdAt: '2026-11-18T12:00:00Z' },
]

const initialVerifications: ProviderVerificationItemResponse[] = [
  { userId: 'user-provider-2', fullName: 'Layla Hassan', email: 'layla@example.com', phone: '+966500000202', city: 'Dammam', bio: 'Reliable personal errands and shopping assistant.', verificationStatus: 'pending', hasIdDocument: true, submissionId: 'demo-layla-v1', submittedAt: '2026-11-26T13:20:00Z', updatedAt: '2026-11-26T13:20:00Z' },
  { userId: 'provider-pending-2', fullName: 'Abdullah Ibrahim', email: 'abdullah@example.com', phone: '+966500000203', city: 'Riyadh', bio: 'Available for deliveries and waiting services.', verificationStatus: 'pending', hasIdDocument: true, submissionId: 'demo-abdullah-v1', submittedAt: '2026-11-25T08:45:00Z', updatedAt: '2026-11-25T08:45:00Z' },
  { userId: 'provider-rejected', fullName: 'Hana Mansour', email: 'hana@example.com', phone: '+966500000204', city: 'Jeddah', verificationStatus: 'rejected', hasIdDocument: true, submissionId: 'demo-hana-v1', submittedAt: null, verificationRejectionReason: 'The uploaded ID is not readable.', updatedAt: '2026-11-22T16:10:00Z' },
]

const initialModeration: ModerationItemResponse[] = [
  { id: 'mod-1', type: 'admin_note', postId: 'post-1', clientId: 'user-client-1', clientName: 'Mohammed Al-Qahtani', providerId: 'user-provider-1', providerName: 'Fahad Saleh', providerSuspended: false, rating: 2, text: 'The provider arrived late and asked for an extra fee.', adminStatus: 'unread', createdAt: '2026-11-28T11:00:00Z' },
  { id: 'mod-2', type: 'cancellation', postId: 'post-4', clientId: 'user-client-2', clientName: 'Nora Abdullah', providerId: 'user-provider-2', providerName: 'Layla Hassan', providerSuspended: true, postStatusAtCancel: 'assigned', text: 'The client cancelled because the clinic appointment changed.', adminStatus: 'reviewed', adminActionLog: 'Reviewed and no provider action required.', createdAt: '2026-11-18T12:30:00Z' },
]

const initialState: DashboardMockState = {
  users: initialUsers,
  posts: initialPosts,
  verifications: initialVerifications,
  moderation: initialModeration,
  categories: initialCategories,
}

function cloneState(state: DashboardMockState): DashboardMockState {
  return JSON.parse(JSON.stringify(state)) as DashboardMockState
}

function loadState(): DashboardMockState {
  if (typeof window === 'undefined') return cloneState(initialState)
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY)
    if (!saved) return cloneState(initialState)
    const state = JSON.parse(saved) as DashboardMockState
    state.verifications = state.verifications.map((item) => {
      const seed = initialVerifications.find((candidate) => candidate.userId === item.userId)
      return {
        ...item,
        submissionId: item.submissionId ?? (item.hasIdDocument ? seed?.submissionId ?? null : null),
        submittedAt: item.submittedAt ?? seed?.submittedAt ?? null,
      }
    })
    return state
  } catch {
    return cloneState(initialState)
  }
}

let state = loadState()

function persist(): void {
  if (typeof window !== 'undefined') {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
  }
}

export function getDashboardMockState(): DashboardMockState {
  return state
}

export function resetDashboardMockState(): void {
  state = cloneState(initialState)
  persist()
}

function paginate<T>(items: T[], page = 1, limit = 20): { data: T[]; total: number; page: number; limit: number } {
  const safePage = Math.max(1, page)
  const safeLimit = Math.max(1, limit)
  const start = (safePage - 1) * safeLimit
  return { data: items.slice(start, start + safeLimit), total: items.length, page: safePage, limit: safeLimit }
}

export function mockOverview(): AdminOverviewResponse {
  const pending = mockListVerifications({ status: 'pending', sort: 'oldest' })
  return {
    totalUsers: state.users.length,
    clientsCount: state.users.filter((u) => u.role === 'client').length,
    providersCount: state.users.filter((u) => u.role === 'provider').length,
    suspendedProvidersCount: state.users.filter((u) => u.role === 'provider' && u.isSuspended).length,
    openPostsCount: state.posts.filter((p) => p.status === 'open').length,
    activePostsCount: state.posts.filter((p) => ['assigned', 'on_the_way', 'in_progress'].includes(p.status)).length,
    completedPostsCount: state.posts.filter((p) => p.status === 'completed').length,
    cancelledPostsCount: state.posts.filter((p) => p.status === 'cancelled').length,
    unreadModerationCount: state.moderation.filter((m) => m.adminStatus === 'unread').length,
    pendingVerificationsCount: pending.total,
    oldestPendingVerificationSubmittedAt: pending.data[0]?.submittedAt ?? null,
  }
}

export function mockListUsers(query: { role?: 'all' | 'client' | 'provider'; isSuspended?: boolean; search?: string; page?: number; limit?: number }): PaginatedAdminUsersResponse {
  let items = [...state.users]
  if (query.role && query.role !== 'all') items = items.filter((u) => u.role === query.role)
  if (query.isSuspended !== undefined) items = items.filter((u) => u.isSuspended === query.isSuspended)
  const search = query.search?.trim().toLowerCase()
  if (search) items = items.filter((u) => [u.fullName, u.email, u.phone].some((value) => value.toLowerCase().includes(search)))
  return paginate(items, query.page, query.limit)
}

export function mockSetUserSuspension(id: string, body: SuspendUserRequest): UserResponse {
  const item = state.users.find((u) => u.id === id)
  if (!item) throw new Error(`Mock user ${id} was not found.`)
  item.isSuspended = body.isSuspended
  persist()
  return {
    id: item.id,
    fullName: item.fullName,
    email: item.email,
    phone: item.phone,
    role: item.role,
    city: item.city,
    avatarUrl: item.avatarUrl,
    isSuspended: item.isSuspended,
    createdAt: item.createdAt,
  }
}

export function mockListPosts(query: { status?: AdminPostItemResponse['status']; city?: string; categoryId?: string; page?: number; limit?: number }): PaginatedAdminPostsResponse {
  let items = [...state.posts].sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  if (query.status) items = items.filter((p) => p.status === query.status)
  if (query.city) items = items.filter((p) => p.city.toLowerCase().includes(query.city!.toLowerCase()))
  if (query.categoryId) items = items.filter((p) => p.category.id === query.categoryId)
  return paginate(items, query.page, query.limit)
}

export function mockGetPostById(id: string): PostResponse {
  const post = state.posts.find((p) => p.id === id)
  if (!post) throw new Error(`Mock post ${id} was not found.`)
  return {
    id: post.id,
    clientId: post.clientId,
    assignedProviderId: post.assignedProviderId,
    category: post.category,
    description: post.description,
    city: post.city,
    area: post.area,
    exactAddress: `${post.area}, ${post.city}`,
    maxPrice: post.maxPrice,
    timingType: post.timingType,
    status: post.status,
    isExpired: post.isExpired,
    offersCount: post.offersCount,
    createdAt: post.createdAt,
  } as PostResponse
}

export function mockListModeration(query: { type?: 'all' | ModerationItemResponse['type']; adminStatus?: AdminStatus; page?: number; limit?: number }): PaginatedModerationResponse {
  let items = [...state.moderation].sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  if (query.type && query.type !== 'all') items = items.filter((m) => m.type === query.type)
  if (query.adminStatus) items = items.filter((m) => m.adminStatus === query.adminStatus)
  return paginate(items, query.page, query.limit)
}

export function mockUpdateModeration(type: ModerationItemResponse['type'], id: string, body: UpdateModerationStatusRequest): ModerationItemResponse {
  const item = state.moderation.find((m) => m.type === type && m.id === id)
  if (!item) throw new Error(`Mock moderation item ${id} was not found.`)
  item.adminStatus = body.adminStatus
  item.adminActionLog = body.adminActionLog ?? null
  persist()
  return { ...item }
}

export function mockListVerifications(
  query: NonNullable<ListProviderVerificationsData['query']>,
): PaginatedProviderVerificationsResponse {
  const items = state.verifications.filter((item) =>
    !query.status || query.status === 'all' || item.verificationStatus === query.status,
  )
  const direction = query.sort === 'newest' ? -1 : 1
  if (query.sort) {
    items.sort((left, right) => {
      if (!left.submittedAt || !right.submittedAt) {
        return Number(!left.submittedAt) - Number(!right.submittedAt) || left.userId.localeCompare(right.userId)
      }
      return direction * (Date.parse(left.submittedAt) - Date.parse(right.submittedAt)) ||
        left.userId.localeCompare(right.userId)
    })
  }
  return paginate(items.map((item) => ({ ...item })), query.page, query.limit)
}

function findVerification(userId: string, submissionId: string): ProviderVerificationItemResponse {
  const item = state.verifications.find((candidate) => candidate.userId === userId)
  if (!item || !item.hasIdDocument) throw new ApiError(404, 'NOT_FOUND', i18n.t('errors.mockDocumentUnavailable'))
  if (item.submissionId !== submissionId) throw new ApiError(409, 'CONFLICT', i18n.t('errors.mockDocumentChanged'))
  return item
}

export function mockReviewVerification(userId: string, body: ReviewProviderVerificationRequest): ProviderVerificationItemResponse {
  const item = findVerification(userId, body.submissionId)
  if (item.verificationStatus !== 'pending') throw new ApiError(409, 'CONFLICT', i18n.t('errors.mockAlreadyReviewed'))
  const reason = body.status === 'rejected' ? (body.reason?.trim() ?? '') : null
  if (reason !== null && (reason.length < 3 || reason.length > 300)) {
    throw new ApiError(400, 'VALIDATION_FAILED', i18n.t('errors.mockReasonLength'))
  }
  item.verificationStatus = body.status
  item.verificationRejectionReason = reason
  item.updatedAt = new Date().toISOString()
  const user = state.users.find((candidate) => candidate.id === userId)
  if (user) user.verificationStatus = body.status
  persist()
  return { ...item }
}

export function mockVerificationDocument(userId: string, submissionId: string): Blob {
  findVerification(userId, submissionId)
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="420"><rect width="640" height="420" fill="#eef2f7"/><rect x="40" y="40" width="560" height="340" rx="16" fill="#fff" stroke="#94a3b8"/><circle cx="170" cy="165" r="58" fill="#cbd5e1"/><rect x="260" y="115" width="250" height="24" rx="12" fill="#94a3b8"/><rect x="260" y="165" width="210" height="18" rx="9" fill="#cbd5e1"/><rect x="260" y="205" width="230" height="18" rx="9" fill="#cbd5e1"/><text x="320" y="315" font-family="Arial" font-size="24" fill="#475569">MOCK ID DOCUMENT</text></svg>`
  return new Blob([svg], { type: 'image/svg+xml' })
}

export function mockListCategories(): CategoryResponse[] {
  return state.categories.map((category) => ({ ...category }))
}

export function mockCreateCategory(body: CreateCategoryRequest): CategoryResponse {
  const category: CategoryResponse = { id: `cat-${Date.now()}`, ...body, isActive: true }
  state.categories.push(category)
  persist()
  return { ...category }
}

export function mockUpdateCategory(id: string, body: UpdateCategoryRequest): CategoryResponse {
  const category = state.categories.find((item) => item.id === id)
  if (!category) throw new Error(`Mock category ${id} was not found.`)
  Object.assign(category, body)
  persist()
  return { ...category }
}
