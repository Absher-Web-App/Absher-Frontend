import { lazy, Suspense } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router'
import { RequireClient } from './RequireClient'
import { RequireRole } from './RequireRole'

const ClientLayout = lazy(() => import('../../layouts/ClientLayout').then(m => ({ default: m.ClientLayout })))
const ProviderLayout = lazy(() => import('../../layouts/ProviderLayout').then(m => ({ default: m.ProviderLayout })))
const ProviderPlaceholderPage = lazy(() => import('../../pages/provider/ProviderPlaceholderPage').then(m => ({ default: m.ProviderPlaceholderPage })))
const ProviderRegisterPage = lazy(() => import('../../pages/auth/ProviderRegisterPage').then(m => ({ default: m.ProviderRegisterPage })))
const PostFeedPage = lazy(() => import('../../pages/provider/PostFeedPage').then(m => ({ default: m.PostFeedPage })))
const PublicPostDetailsPage = lazy(() => import('../../pages/provider/PostDetailsPage').then(m => ({ default: m.PostDetailsPage })))
const OwnProviderProfilePage = lazy(() => import('../../pages/provider/ProviderProfilePage').then(m => ({ default: m.ProviderProfilePage })))
const PublicLayout = lazy(() => import('../../layouts/PublicLayout').then(m => ({ default: m.PublicLayout })))
const ClientRegisterPage = lazy(() => import('../../pages/auth/ClientRegisterPage').then(m => ({ default: m.ClientRegisterPage })))
const LoginPage = lazy(() => import('../../pages/auth/LoginPage').then(m => ({ default: m.LoginPage })))
const CreatePostPage = lazy(() => import('../../pages/client/CreatePostPage').then(m => ({ default: m.CreatePostPage })))
const MyPostsPage = lazy(() => import('../../pages/client/MyPostsPage').then(m => ({ default: m.MyPostsPage })))
const PaymentHistoryPage = lazy(() => import('../../pages/client/PaymentHistoryPage').then(m => ({ default: m.PaymentHistoryPage })))
const PostDetailsPage = lazy(() => import('../../pages/client/PostDetailsPage').then(m => ({ default: m.PostDetailsPage })))
const ProviderProfilePage = lazy(() => import('../../pages/client/ProviderProfilePage').then(m => ({ default: m.ProviderProfilePage })))
const AccessDeniedPage = lazy(() => import('../../pages/public/AccessDeniedPage').then(m => ({ default: m.AccessDeniedPage })))
const LandingPage = lazy(() => import('../../pages/public/LandingPage').then(m => ({ default: m.LandingPage })))
const NotFoundPage = lazy(() => import('../../pages/public/NotFoundPage').then(m => ({ default: m.NotFoundPage })))

export function AppRouter() {
  return <BrowserRouter><AppRoutes /></BrowserRouter>
}

export function AppRoutes() {
  return (
    <Suspense fallback={<main><p role="status">Loading page…</p></main>}>
      <Routes>
        <Route element={<PublicLayout />}>
          <Route index element={<LandingPage />} />
          <Route path="login" element={<LoginPage />} />
          <Route path="register/client" element={<ClientRegisterPage />} />
          <Route path="register/provider" element={<ProviderRegisterPage />} />
          <Route path="access-denied" element={<AccessDeniedPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>

        <Route path="provider" element={<RequireRole role="provider" />}>
          <Route element={<ProviderLayout />}>
            <Route index element={<ProviderPlaceholderPage title="Provider dashboard" />} />
            <Route path="posts" element={<PostFeedPage />} />
            <Route path="posts/:postId" element={<PublicPostDetailsPage />} />
            <Route path="offers" element={<ProviderPlaceholderPage title="My offers" />} />
            <Route path="jobs" element={<ProviderPlaceholderPage title="Active jobs" />} />
            <Route path="jobs/:postId" element={<ProviderPlaceholderPage title="Active job details" />} />
            <Route path="profile" element={<OwnProviderProfilePage />} />
            <Route path="earnings" element={<ProviderPlaceholderPage title="Earnings" />} />
            <Route path="*" element={<NotFoundPage />} />
          </Route>
        </Route>

        <Route path="client" element={<RequireClient />}>
          <Route element={<ClientLayout />}>
            <Route index element={<Navigate to="posts" replace />} />
            <Route path="posts" element={<MyPostsPage />} />
            <Route path="posts/new" element={<CreatePostPage />} />
            <Route path="posts/:postId" element={<PostDetailsPage />} />
            <Route path="providers/:providerId" element={<ProviderProfilePage />} />
            <Route path="payments" element={<PaymentHistoryPage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Route>
        </Route>
      </Routes>
    </Suspense>
  )
}
