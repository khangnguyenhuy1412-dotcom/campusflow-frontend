import { lazy } from 'react'
import { Route, Routes } from 'react-router'
import { Layout } from './components/Layout'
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
const MyItemsPage = lazy(() => import('./pages/MyItemsPage').then((module) => ({ default: module.MyItemsPage })))
const ProfilePage = lazy(() => import('./pages/ProfilePage').then((module) => ({ default: module.ProfilePage })))
const RegisterPage = lazy(() => import('./pages/RegisterPage').then((module) => ({ default: module.RegisterPage })))
const ResetPasswordPage = lazy(() => import('./pages/ResetPasswordPage').then((module) => ({ default: module.ResetPasswordPage })))
const SettingsPage = lazy(() => import('./pages/SettingsPage').then((module) => ({ default: module.SettingsPage })))
const VerifyEmailPage = lazy(() => import('./pages/VerifyEmailPage').then((module) => ({ default: module.VerifyEmailPage })))
const WantedPage = lazy(() => import('./pages/WantedPage').then((module) => ({ default: module.WantedPage })))

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<HomePage />} />
        <Route path="items/:id" element={<ItemDetailPage />} />
        <Route path="users/:id" element={<ProfilePage />} />
        <Route path="wanted" element={<WantedPage />} />
        <Route path="login" element={<LoginPage />} />
        <Route path="register" element={<RegisterPage />} />
        <Route path="verify-email" element={<VerifyEmailPage />} />
        <Route path="forgot-password" element={<ForgotPasswordPage />} />
        <Route path="reset-password" element={<ResetPasswordPage />} />

        <Route element={<RequireAuth />}>
          <Route path="settings" element={<SettingsPage />} />
          <Route path="me/items" element={<MyItemsPage />} />
          <Route path="chat" element={<ChatPage />} />
          <Route path="chat/:id" element={<ChatPage />} />
          <Route path="exchanges" element={<ExchangesPage />} />
          <Route path="exchanges/:id" element={<ExchangeDetailPage />} />
        </Route>
        <Route element={<RequireAuth verified />}>
          <Route path="items/new" element={<ItemFormPage />} />
          <Route path="items/:id/edit" element={<ItemFormPage />} />
        </Route>

        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  )
}
