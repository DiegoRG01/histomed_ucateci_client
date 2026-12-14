import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { BrowserRouter } from 'react-router-dom'
import { AuthProvider } from '@/features/auth/context/AuthProvider'
import { Toaster } from '@/components/ui/sonner'
import { isApiError } from '@/lib/api-client'
import type { ReactNode } from 'react'

/** Solo se reintenta lo que puede resolverse solo: sin conexión (status 0) o error del servidor (5xx). */
function esReintentable(error: unknown): boolean {
  if (!isApiError(error)) return false
  return error.status === 0 || error.status >= 500
}

/**
 * Valores por defecto de las consultas (CA-04). Cada lectura clínica y cada denegación quedan en la
 * bitácora (RF-08, criterio 5): reintentar un 4xx o volver a pedir los datos al enfocar la ventana
 * multiplicaría esos registros. Las mutaciones ya invalidan las consultas que cambian.
 */
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: (intentos, error) => esReintentable(error) && intentos < 2,
      refetchOnWindowFocus: false,
      staleTime: 30_000,
    },
    mutations: {
      retry: false,
    },
  },
})

export function AppProviders({ children }: { children: ReactNode }) {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <BrowserRouter>
          {children}
          <Toaster />
        </BrowserRouter>
      </AuthProvider>
    </QueryClientProvider>
  )
}
