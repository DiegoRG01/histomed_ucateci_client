import { useEffect, useSyncExternalStore } from 'react'
import { useLocation } from 'react-router-dom'
import {
  cronometrajeActivo,
  finalizarMedicion,
  leerCronometraje,
  suscribirCronometraje,
} from '@/lib/cronometraje'

export function useCronometraje() {
  return useSyncExternalStore(suscribirCronometraje, leerCronometraje)
}

/** Marca el fin cuando los datos críticos de `estudianteId` ya se pintaron. `undefined` = todavía no hay datos. */
export function useMarcaDatosCriticos(estudianteId: number | undefined) {
  // La clave cambia en cada navegación: buscar otra vez al estudiante abierto también termina la medición.
  const { key } = useLocation()
  useEffect(() => {
    if (estudianteId === undefined || !cronometrajeActivo()) return
    let segundo = 0
    const primero = requestAnimationFrame(() => {
      segundo = requestAnimationFrame(finalizarMedicion)
    })
    return () => {
      cancelAnimationFrame(primero)
      cancelAnimationFrame(segundo)
    }
  }, [estudianteId, key])
}
