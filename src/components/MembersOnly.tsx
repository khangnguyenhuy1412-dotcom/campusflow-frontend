import { Navigate, Outlet } from 'react-router'
import { useAuth } from '../auth/useAuth'
import { isAdmin } from '../lib/moderation'

/** Marketplace pages (posting, deals, chat, favorites...) are for students; admins go to the admin area. */
export function MembersOnly() {
  const { user } = useAuth()
  return isAdmin(user?.roles) ? <Navigate to="/admin" replace /> : <Outlet />
}
