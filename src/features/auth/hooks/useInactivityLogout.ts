import { useCallback, useEffect, useRef, useState } from 'react'
import { peekToken } from '@/lib/auth-token'
import { decodeJwt } from '@/lib/jwt'
import {
  AVISO_INACTIVIDAD_SEGUNDOS,
  leerUltimaActividad,
  leerUltimoIntentoRenovacion,
  registrarActividad,
} from '@/lib/sesion'

/** Eventos que cuentan como actividad: solo entrada del usuario, nunca tráfico de red (CA-06). */
const EVENTOS_ACTIVIDAD = ['pointerdown', 'keydown', 'wheel', 'touchstart'] as const
/** Como mucho una escritura del reloj compartido cada 5 s. */
const ESCRITURA_MIN_MS = 5_000
/** Como mucho una renovación por minuto, contando todas las pestañas. */
const RENOVACION_MIN_MS = 60_000
/** Se renueva solo cuando el token ya consumió esta fracción de su vida. */
const RENOVACION_FRACCION = 0.2

type Opciones = {
  /** Minutos sin actividad antes del cierre (D-06). */
  minutos: number
  /**
   * Cierre. `inactividad` si se agotó el plazo sin actividad; `expirada` si venció antes el token
   * (por ejemplo, porque no se pudo renovar).
   */
  onTimeout: (motivo: 'inactividad' | 'expirada') => void
  /** Pide un token nuevo; solo se llama tras actividad real del usuario. */
  onRenovar: () => Promise<unknown>
}

type EstadoInactividad = {
  /** true en el último minuto antes del cierre. */
  aviso: boolean
  segundosRestantes: number
  /** El usuario confirma que sigue trabajando: reinicia el reloj y renueva el token. */
  seguirTrabajando: () => void
}

function vidaDelToken(): { emitidoMs: number; expiraMs: number } | null {
  // peekToken (no getToken) para no borrar nada desde el temporizador.
  const token = peekToken()
  const claims = token ? decodeJwt(token) : null
  if (!claims?.exp) return null
  const expiraMs = claims.exp * 1000
  const emitidoMs = claims.iat ? claims.iat * 1000 : expiraMs
  return { emitidoMs, expiraMs }
}

/**
 * Cierre de sesión por inactividad (RNF-06, B6, D-06) y renovación del token ante actividad (SEC-07).
 *
 * - El reloj de actividad vive en localStorage, así que todas las pestañas comparten uno.
 * - Solo el teclado y el puntero cuentan como actividad; las consultas automáticas no.
 * - El cierre llega a los `minutos` de la última actividad o al vencer el token, lo que ocurra antes;
 *   el aviso aparece `AVISO_INACTIVIDAD_SEGUNDOS` antes.
 * - Renovación (POST /auth/renovar): solo si hubo actividad del usuario después del último intento
 *   (o del inicio de sesión) y ya pasó la fracción RENOVACION_FRACCION de la vida del token, nunca
 *   menos de un minuto. Se comprueba al haber actividad y en cada segundo, así que, mientras haya
 *   actividad, el token no vence antes que el plazo de inactividad.
 * - Al volver a la pestaña (o al despertar el equipo) se comprueba en el acto, sin contar como
 *   actividad.
 */
export function useInactivityLogout({ minutos, onTimeout, onRenovar }: Opciones): EstadoInactividad {
  const [aviso, setAviso] = useState(false)
  const [segundosRestantes, setSegundosRestantes] = useState(AVISO_INACTIVIDAD_SEGUNDOS)

  const avisoRef = useRef(false)
  const cerradoRef = useRef(false)
  const ultimaEscrituraRef = useRef(0)
  const onTimeoutRef = useRef(onTimeout)
  const onRenovarRef = useRef(onRenovar)
  const comprobarRef = useRef<() => void>(() => undefined)

  useEffect(() => {
    onTimeoutRef.current = onTimeout
    onRenovarRef.current = onRenovar
  }, [onTimeout, onRenovar])

  useEffect(() => {
    cerradoRef.current = false
    const limiteMs = minutos * 60_000
    const avisoMs = AVISO_INACTIVIDAD_SEGUNDOS * 1000

    function intentarRenovar(ahora: number, ultima: number) {
      const vida = vidaDelToken()
      if (!vida) return
      // Todo en el reloj del navegador (el último intento lo registra también el inicio de sesión),
      // para no depender del desfase con el reloj del servidor.
      const ultimoIntento = leerUltimoIntentoRenovacion()
      if (ultima <= ultimoIntento) return
      const umbral = Math.max(
        RENOVACION_MIN_MS,
        (vida.expiraMs - vida.emitidoMs) * RENOVACION_FRACCION,
      )
      if (ahora - ultimoIntento < umbral) return
      void onRenovarRef.current()
    }

    function comprobar() {
      if (cerradoRef.current) return
      const ahora = Date.now()
      const ultima = leerUltimaActividad() ?? ahora
      if (!avisoRef.current) intentarRenovar(ahora, ultima)

      const vida = vidaDelToken()
      const limite = Math.min(ultima + limiteMs, vida?.expiraMs ?? Number.POSITIVE_INFINITY)
      const restante = limite - ahora
      if (restante <= 0) {
        cerradoRef.current = true
        avisoRef.current = false
        setAviso(false)
        onTimeoutRef.current(ultima + limiteMs <= ahora ? 'inactividad' : 'expirada')
        return
      }
      const enAviso = restante <= avisoMs
      avisoRef.current = enAviso
      setAviso(enAviso)
      if (enAviso) setSegundosRestantes(Math.ceil(restante / 1000))
    }
    comprobarRef.current = comprobar

    function onActividad() {
      // Con el aviso abierto solo cuentan sus botones: un movimiento casual no lo cierra.
      if (avisoRef.current || cerradoRef.current) return
      const ahora = Date.now()
      if (ahora - ultimaEscrituraRef.current < ESCRITURA_MIN_MS) return
      ultimaEscrituraRef.current = ahora
      registrarActividad(ahora)
      intentarRenovar(ahora, ahora)
    }

    function onVisibilidad() {
      if (document.visibilityState === 'visible') comprobar()
    }

    for (const evento of EVENTOS_ACTIVIDAD) {
      window.addEventListener(evento, onActividad, { passive: true, capture: true })
    }
    document.addEventListener('visibilitychange', onVisibilidad)
    const intervalo = window.setInterval(comprobar, 1000)
    comprobar()

    return () => {
      for (const evento of EVENTOS_ACTIVIDAD) {
        window.removeEventListener(evento, onActividad, { capture: true })
      }
      document.removeEventListener('visibilitychange', onVisibilidad)
      window.clearInterval(intervalo)
    }
  }, [minutos])

  const seguirTrabajando = useCallback(() => {
    const ahora = Date.now()
    ultimaEscrituraRef.current = ahora
    registrarActividad(ahora)
    avisoRef.current = false
    setAviso(false)
    // La comprobación renueva el token: hay actividad posterior a su emisión.
    comprobarRef.current()
  }, [])

  return { aviso, segundosRestantes, seguirTrabajando }
}
