import { lazy, Suspense } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router'
import { useLang } from '../../shared/i18n/i18n'
import { BackToTop } from '../../shared/ui/BackToTop'
import { AuthSkeleton, PageSkeleton } from '../../shared/ui/Skeleton'
import { PageTransition } from './PageTransition'
import { RequireClient } from './RequireClient'
import { RequireRole } from './RequireRole'
import { appConfig } from '../config'
import { supportsEmailVerification, supportsPasswordReset } from '../../features/auth/auth.api'

const DemoToolbar = import.meta.env.DEV ? lazy(() => import('../../mocks/DemoToolbar')) : null

const ClientLayout = lazy(() => import('../../layouts/ClientLayout').then(m => ({ default: m.ClientLayout })))
const ProviderLayout = lazy(() => import('../../layouts/ProviderLayout').then(m => ({ default: m.ProviderLayout })))
const ProviderRegisterPage = lazy(() => import('../../pages/auth/ProviderRegisterPage').then(m => ({ default: m.ProviderRegisterPage })))
const PostFeedPage = lazy(() => import('../../pages/provider/PostFeedPage').then(m => ({ default: m.PostFeedPage })))
const PublicPostDetailsPage = lazy(() => import('../../pages/provider/PostDetailsPage').then(m => ({ default: m.PostDetailsPage })))
const OwnProviderProfilePage = lazy(() => import('../../pages/provider/ProviderProfilePage').then(m => ({ default: m.ProviderProfilePage })))
const PublicLayout = lazy(() => import('../../layouts/PublicLayout').then(m => ({ default: m.PublicLayout })))
const ClientRegisterPage = lazy(() => import('../../pages/auth/ClientRegisterPage').then(m => ({ default: m.ClientRegisterPage })))
const LoginPage = lazy(() => import('../../pages/auth/LoginPage').then(m => ({ default: m.LoginPage })))
const CreatePostPage = lazy(() => import('../../pages/client/CreatePostPage').then(m => ({ default: m.CreatePostPage })))
const ClientLandingPage = lazy(() => import('../../pages/client/ClientLandingPage').then(m => ({ default: m.ClientLandingPage })))
const ClientHomePage = lazy(() => import('../../pages/client/ClientHomePage').then(m => ({ default: m.ClientHomePage })))
const MyPostsPage = lazy(() => import('../../pages/client/MyPostsPage').then(m => ({ default: m.MyPostsPage })))
const PaymentHistoryPage = lazy(() => import('../../pages/client/PaymentHistoryPage').then(m => ({ default: m.PaymentHistoryPage })))
const PostDetailsPage = lazy(() => import('../../pages/client/PostDetailsPage').then(m => ({ default: m.PostDetailsPage })))
const FavoritesPage = lazy(() => import('../../pages/client/FavoritesPage').then(m => ({ default: m.FavoritesPage })))
const ClientProfilePage = lazy(() => import('../../pages/client/ClientProfilePage').then(m => ({ default: m.ClientProfilePage })))
const ProviderProfilePage = lazy(() => import('../../pages/client/ProviderProfilePage').then(m => ({ default: m.ProviderProfilePage })))
const AccessDeniedPage = lazy(() => import('../../pages/public/AccessDeniedPage').then(m => ({ default: m.AccessDeniedPage })))
const LandingPage = lazy(() => import('../../pages/public/LandingPage').then(m => ({ default: m.LandingPage })))
const ServiceDetailsPage = lazy(() => import('../../pages/public/ServiceDetailsPage').then(m => ({ default: m.ServiceDetailsPage })))
const NotFoundPage = lazy(() => import('../../pages/public/NotFoundPage').then(m => ({ default: m.NotFoundPage })))

const AuthLayout = lazy(() => import('../../layouts/AuthLayout').then(m => ({ default: m.AuthLayout })))
const ForgotPasswordPage = lazy(() => import('../../pages/auth/ForgotPasswordPage').then(m => ({ default: m.ForgotPasswordPage })))
const VerifyResetCodePage = lazy(() => import('../../pages/auth/VerifyResetCodePage').then(m => ({ default: m.VerifyResetCodePage })))
const VerifyEmailPage = lazy(() => import('../../pages/auth/VerifyEmailPage').then(m => ({ default: m.VerifyEmailPage })))
const ResetPasswordPage = lazy(() => import('../../pages/auth/ResetPasswordPage').then(m => ({ default: m.ResetPasswordPage })))
const ActiveJobsPage = lazy(() => import('../../pages/provider/ActiveJobsPage').then(m => ({ default: m.ActiveJobsPage })))
const ActiveJobDetailsPage = lazy(() => import('../../pages/provider/ActiveJobDetailsPage').then(m => ({ default: m.ActiveJobDetailsPage })))
const EarningsPage = lazy(() => import('../../pages/provider/EarningsPage').then(m => ({ default: m.EarningsPage })))
const ProviderDashboardPage = lazy(() => import('../../pages/provider/ProviderDashboardPage').then(m => ({ default: m.ProviderDashboardPage })))
const MyOffersPage = lazy(() => import('../../pages/provider/MyOffersPage').then(m => ({ default: m.MyOffersPage })))

// Chats live inside their service pages; old messages links redirect there.
const MessagesRedirect = lazy(() => import('../../features/chat/components/MessagesRedirect').then(m => ({ default: m.MessagesRedirect })))

export function AppRouter() {
  // A language change remounts the pages, so texts picked outside components follow it too.
  const { lang } = useLang()
  return <BrowserRouter>
    {DemoToolbar && appConfig.showDevTools && <Suspense fallback={null}><DemoToolbar /></Suspense>}
    <PageTransition key={lang}><AppRoutes /></PageTransition>
    <BackToTop />
  </BrowserRouter>
}

export function AppRoutes() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Routes>
        <Route index element={<LandingPage />} />
        <Route path="services/:serviceId" element={<ServiceDetailsPage />} />
        <Route element={<Suspense fallback={<AuthSkeleton />}><AuthLayout /></Suspense>}>
          <Route path="login" element={<LoginPage />} />
          <Route path="register/client" element={<ClientRegisterPage />} />
          <Route path="register/provider" element={<ProviderRegisterPage />} />
          <Route path="verify-email" element={supportsEmailVerification ? <VerifyEmailPage /> : <Navigate to="/login" replace />} />
          <Route path="forgot-password" element={supportsPasswordReset ? <ForgotPasswordPage /> : <Navigate to="/login" replace />} />
          <Route path="forgot-password/verify" element={supportsPasswordReset ? <VerifyResetCodePage /> : <Navigate to="/login" replace />} />
          <Route path="reset-password" element={supportsPasswordReset ? <ResetPasswordPage /> : <Navigate to="/login" replace />} />
        </Route>
        <Route element={<PublicLayout />}>
          <Route path="access-denied" element={<AccessDeniedPage />} />
        </Route>
        {/* The 404 brings its own header and footer, like the designed pages. */}
        <Route path="*" element={<NotFoundPage />} />

        <Route path="provider" element={<RequireRole role="provider" />}>
          {/* The designed feed brings its own header and footer, like the client home. */}
          <Route path="posts" element={<PostFeedPage />} />
          <Route element={<ProviderLayout />}>
            <Route index element={<ProviderDashboardPage />} />
            <Route path="posts/:postId" element={<PublicPostDetailsPage />} />
            <Route path="offers" element={<MyOffersPage />} />
            <Route path="jobs" element={<ActiveJobsPage />} />
            <Route path="jobs/:postId" element={<ActiveJobDetailsPage />} />
            <Route path="messages/:conversationId?" element={<MessagesRedirect />} />
            <Route path="profile" element={<OwnProviderProfilePage />} />
            <Route path="earnings" element={<EarningsPage />} />
          </Route>
          <Route path="*" element={<NotFoundPage />} />
        </Route>

        <Route path="client" element={<RequireClient />}>
          <Route index element={<ClientHomePage />} />
          {/* Designed pages bring their own header and footer. */}
          <Route path="home" element={<ClientLandingPage />} />
          <Route path="posts/:postId" element={<PostDetailsPage />} />
          <Route element={<ClientLayout />}>
            <Route path="posts" element={<MyPostsPage />} />
            <Route path="posts/new" element={<CreatePostPage />} />
            <Route path="messages/:conversationId?" element={<MessagesRedirect />} />
            <Route path="providers/:providerId" element={<ProviderProfilePage />} />
            <Route path="payments" element={<PaymentHistoryPage />} />
            <Route path="profile" element={<ClientProfilePage />} />
            <Route path="favorites" element={<FavoritesPage />} />
          </Route>
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </Suspense>
  )
}
