import { lazy } from 'react'
import { Navigate, Route, Routes } from 'react-router'
import { Layout } from './components/Layout'
import { MembersOnly } from './components/MembersOnly'
import { RequireAuth } from './components/RequireAuth'
import { HomePage } from './pages/HomePage'
import { NotFoundPage } from './pages/NotFoundPage'

// Pages other than the home page load on demand, keeping the first download small
const ChatPage = lazy(() => import('./pages/ChatPage').then((module) => ({ default: module.ChatPage })))
const ExchangeDetailPage = lazy(() => import('./pages/ExchangeDetailPage').then((module) => ({ default: module.ExchangeDetailPage })))
const ExchangesPage = lazy(() => import('./pages/ExchangesPage').then((module) => ({ default: module.ExchangesPage })))
const ForgotPasswordPage = lazy(() => import('./pages/ForgotPasswordPage').then((module) => ({ default: module.ForgotPasswordPage })))
const ItemDetailPage = lazy(() => import('./pages/ItemDetailPage').then((module) => ({ default: module.ItemDetailPage })))
const ItemFormPage = lazy(() => import('./pages/ItemFormPage').then((module) => ({ default: module.ItemFormPage })))
const LoginPage = lazy(() => import('./pages/LoginPage').then((module) => ({ default: module.LoginPage })))
const FavoritesPage = lazy(() => import('./pages/FavoritesPage').then((module) => ({ default: module.FavoritesPage })))
const StatsPage = lazy(() => import('./pages/StatsPage').then((module) => ({ default: module.StatsPage })))
const PaymentPage = lazy(() => import('./pages/PaymentPage').then((module) => ({ default: module.PaymentPage })))
const PaymentsHistoryPage = lazy(() => import('./pages/PaymentsHistoryPage').then((module) => ({ default: module.PaymentsHistoryPage })))
const UrgentPage = lazy(() => import('./pages/UrgentPage').then((module) => ({ default: module.UrgentPage })))
const MyItemsPage = lazy(() => import('./pages/MyItemsPage').then((module) => ({ default: module.MyItemsPage })))
const ProfilePage = lazy(() => import('./pages/ProfilePage').then((module) => ({ default: module.ProfilePage })))
const RegisterPage = lazy(() => import('./pages/RegisterPage').then((module) => ({ default: module.RegisterPage })))
const ResetPasswordPage = lazy(() => import('./pages/ResetPasswordPage').then((module) => ({ default: module.ResetPasswordPage })))
const SettingsPage = lazy(() => import('./pages/SettingsPage').then((module) => ({ default: module.SettingsPage })))
const VerifyEmailPage = lazy(() => import('./pages/VerifyEmailPage').then((module) => ({ default: module.VerifyEmailPage })))
const SupportPage = lazy(() => import('./pages/SupportPage').then((module) => ({ default: module.SupportPage })))
const AdminLayout = lazy(() => import('./pages/admin/AdminLayout').then((module) => ({ default: module.AdminLayout })))
const AdminDashboardPage = lazy(() => import('./pages/admin/AdminDashboardPage').then((module) => ({ default: module.AdminDashboardPage })))
const AdminReportsPage = lazy(() => import('./pages/admin/AdminReportsPage').then((module) => ({ default: module.AdminReportsPage })))
const AdminUsersPage = lazy(() => import('./pages/admin/AdminUsersPage').then((module) => ({ default: module.AdminUsersPage })))
const AdminSupportPage = lazy(() => import('./pages/admin/AdminSupportPage').then((module) => ({ default: module.AdminSupportPage })))
const AdminCatalogPage = lazy(() => import('./pages/admin/AdminCatalogPage').then((module) => ({ default: module.AdminCatalogPage })))
const AdminKeywordsPage = lazy(() => import('./pages/admin/AdminKeywordsPage').then((module) => ({ default: module.AdminKeywordsPage })))
const AdminDisputesPage = lazy(() => import('./pages/admin/AdminDisputesPage').then((module) => ({ default: module.AdminDisputesPage })))
const AdminReturnsPage = lazy(() => import('./pages/admin/AdminReturnsPage').then((module) => ({ default: module.AdminReturnsPage })))
const AdminAuditPage = lazy(() => import('./pages/admin/AdminAuditPage').then((module) => ({ default: module.AdminAuditPage })))
const WalletPage = lazy(() => import('./pages/WalletPage').then((module) => ({ default: module.WalletPage })))
const FinancePage = lazy(() => import('./pages/FinancePage').then((module) => ({ default: module.FinancePage })))
const RewardsPage = lazy(() => import('./pages/RewardsPage').then((module) => ({ default: module.RewardsPage })))
const AdminRewardsPage = lazy(() => import('./pages/AdminRewardsPage').then((module) => ({ default: module.AdminRewardsPage })))
const LeaderboardPage = lazy(() => import('./pages/LeaderboardPage').then((module) => ({ default: module.LeaderboardPage })))
const WantedPage = lazy(() => import('./pages/WantedPage').then((module) => ({ default: module.WantedPage })))

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<HomePage />} />
        <Route path="items/:id" element={<ItemDetailPage />} />
        <Route path="users/:id" element={<ProfilePage />} />
        <Route path="leaderboard" element={<LeaderboardPage />} />
        <Route path="wanted" element={<WantedPage />} />
        <Route path="login" element={<LoginPage />} />
        <Route path="register" element={<RegisterPage />} />
        <Route path="verify-email" element={<VerifyEmailPage />} />
        <Route path="forgot-password" element={<ForgotPasswordPage />} />
        <Route path="reset-password" element={<ResetPasswordPage />} />

        <Route element={<RequireAuth />}>
          <Route path="settings" element={<SettingsPage />} />
          {/* Students only: admin accounts manage the platform and do not trade */}
          <Route element={<MembersOnly />}>
            <Route path="me/items" element={<MyItemsPage />} />
            <Route path="me/favorites" element={<FavoritesPage />} />
            <Route path="me/wallet" element={<WalletPage />} />
            <Route path="me/rewards" element={<RewardsPage />} />
            <Route path="me/stats" element={<StatsPage />} />
            <Route path="urgent" element={<UrgentPage />} />
            <Route path="me/payments" element={<PaymentsHistoryPage />} />
            <Route path="payments/:ref" element={<PaymentPage />} />
            <Route path="chat" element={<ChatPage />} />
            <Route path="chat/:id" element={<ChatPage />} />
            <Route path="exchanges" element={<ExchangesPage />} />
            <Route path="exchanges/:id" element={<ExchangeDetailPage />} />
            <Route path="support" element={<SupportPage />} />
            <Route path="support/:id" element={<SupportPage />} />
          </Route>
          <Route path="admin" element={<AdminLayout />}>
            <Route index element={<AdminDashboardPage />} />
            <Route path="reports" element={<AdminReportsPage />} />
            <Route path="disputes" element={<AdminDisputesPage />} />
            <Route path="returns" element={<AdminReturnsPage />} />
            <Route path="users" element={<AdminUsersPage />} />
            <Route path="catalog" element={<AdminCatalogPage />} />
            <Route path="keywords" element={<AdminKeywordsPage />} />
            <Route path="support" element={<AdminSupportPage />} />
            <Route path="support/:id" element={<AdminSupportPage />} />
            <Route path="finance" element={<FinancePage />} />
            <Route path="rewards" element={<AdminRewardsPage />} />
            <Route path="audit" element={<AdminAuditPage />} />
            <Route path="payouts" element={<Navigate to="/admin/finance" replace />} />
          </Route>
        </Route>
        <Route element={<RequireAuth verified />}>
          <Route element={<MembersOnly />}>
            <Route path="items/new" element={<ItemFormPage />} />
            <Route path="items/:id/edit" element={<ItemFormPage />} />
          </Route>
        </Route>

        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  )
}
