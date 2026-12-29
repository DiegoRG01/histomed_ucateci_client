import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { BrowserRouter } from 'react-router-dom'
import { AuthProvider } from '@/features/auth/context/AuthProvider'
import { Toaster } from '@/components/ui/sonner'
import { isApiError } from '@/lib/api-client'
import type { ReactNode } from 'react'

/**
 * Solo se reintenta lo que puede resolverse solo: sin conexión (status 0) o error del servidor (5xx). Si se agotó el
 * tiempo, no: serían otras dos esperas de 15 s sin decir nada y, si el servidor solo iba lento, tres filas en la bitácora
 * por una consulta.
 */
function esReintentable(error: unknown): boolean {
  if (!isApiError(error) || error.tiempoAgotado) return false
  return error.status === 0 || error.status >= 500
}

/**
 * Valores por defecto de las consultas (CA-04). Cada lectura clínica y cada denegación quedan en la
 * bitácora (RF-08, criterio 5): reintentar un 4xx o volver a pedir los datos al enfocar la ventana
 * multiplicaría esos registros. Las mutaciones ya invalidan las consultas que cambian.
 *
 * `networkMode: 'always'`: el servidor puede estar en este mismo equipo (D-14), que sin red sigue respondiendo aunque
 * el navegador se declare sin conexión. Y si de verdad no responde, la petición falla y se avisa; lo normal en React
 * Query es dejarla en pausa sin decir nada y enviar lo guardado más tarde.
 */
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: (intentos, error) => esReintentable(error) && intentos < 2,
      refetchOnWindowFocus: false,
      staleTime: 30_000,
      networkMode: 'always',
      // Con 'always' dejaría de releer al volver la red; las lecturas clínicas ya lo desactivan por su cuenta.
      refetchOnReconnect: true,
    },
    mutations: {
      retry: false,
      networkMode: 'always',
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
