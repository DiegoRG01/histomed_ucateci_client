import { useCallback } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'

/**
 * Vuelve a la página anterior de la aplicación. Si la página se abrió directamente (enlace, QR o
 * recarga), no hay historial propio y se va a `respaldo`.
 */
export function useVolver(respaldo: string) {
  const navigate = useNavigate()
  const location = useLocation()
  return useCallback(() => {
    if (location.key !== 'default') navigate(-1)
    else navigate(respaldo, { replace: true })
  }, [location.key, navigate, respaldo])
}
