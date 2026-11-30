import { createBrowserRouter, Navigate } from 'react-router-dom'
import { adminRoutes } from './adminRoutes'

/**
 * Shared app router. TEMPORARY: until FE-2 / FE-3 add the public and client/provider
 * routes, "/" and unknown URLs redirect to the admin area. Coordinate edits to this
 * file with FE-2 / FE-3; FE-1 only owns ./adminRoutes.
 */
export const router = createBrowserRouter([
  { path: '/', element: <Navigate to="/admin" replace /> },
  ...adminRoutes,
  { path: '*', element: <Navigate to="/admin" replace /> },
])
