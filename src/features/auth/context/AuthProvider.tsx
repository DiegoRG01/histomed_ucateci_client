import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { AuthContext, type AuthUser } from './AuthContext'
import {
  cuentaActual,
  getToken,
  setToken,
  clearToken,
  getPerfil,
  type PerfilSesion,
} from '@/lib/auth-token'
import { decodeJwt, type JwtClaims } from '@/lib/jwt'
import { setUnauthorizedHandler } from '@/lib/api-client'
import { esPaginaRecuperada } from '@/lib/retorno-login'
import {
  anunciarCierre,
  escucharCierreEnOtraPestana,
  guardarMotivoCierre,
  leerUltimaActividad,
  limpiarActividad,
  minutosInactividad,
  registrarActividad,
  registrarIntentoRenovacion,
  type CierreRegistrado,
  type MotivoCierre,
} from '@/lib/sesion'
import { isRole, type Role } from '@/types/role'
import { cerrarSesionEnServidor, obtenerPerfil, renovarToken } from '../api/login'
import type { LoginResponse, PerfilResponse } from '../types'

// Si llegara un token con varios roles (cuentas anteriores al rol único), se usa el de
// mayor prioridad, igual que la migración V12 del backend.
const PRIORIDAD: Role[] = ['ADMIN', 'ENFERMERIA', 'ALMACEN', 'ESTUDIANTE']

function normalizarRol(valor: string): string {
  // El backend emite las authorities de Spring Security con prefijo "ROLE_".
  return valor.trim().replace(/^ROLE_/, '')
}

function rolesCandidatos(claims: Pick<JwtClaims, 'rol' | 'roles'>): string[] {
  const candidatos: string[] = []
  if (typeof claims.rol === 'string') candidatos.push(claims.rol)
  if (typeof claims.roles === 'string') candidatos.push(...claims.roles.split(','))
  else if (Array.isArray(claims.roles)) candidatos.push(...claims.roles)
  return candidatos.filter((r): r is string => typeof r === 'string' && r.trim() !== '')
}

function elegirRol(candidatos: string[]): Role | null {
  const validos = candidatos.map(normalizarRol).filter(isRole)
  return PRIORIDAD.find((rol) => validos.includes(rol)) ?? null
}

/**
 * Usuario de la sesión. El rol de la respuesta del login o de /auth/me manda (contrato SEC-07); el
 * claim del token es el respaldo para un backend que todavía no envíe `rol`.
 */
function userFrom(token: string, perfil: PerfilSesion | null): AuthUser | null {
  const claims = decodeJwt(token)
  if (!claims) return null
  const rol = elegirRol(perfil?.rol ? [perfil.rol] : []) ?? elegirRol(rolesCandidatos(claims))
  return { username: claims.sub, nombreCompleto: perfil?.nombreCompleto ?? null, rol }
}

function rolDeRespuesta(response: LoginResponse | PerfilResponse): Role | null {
  return elegirRol(
    rolesCandidatos({ rol: response.rol ?? undefined, roles: response.roles ?? undefined }),
  )
}

function minutosDeRespuesta(response: LoginResponse | PerfilResponse): number | null {
  const n = response.inactividadMinutos
  return typeof n === 'number' && Number.isFinite(n) && n > 0 ? n : null
}

function nombreDeRespuesta(response: LoginResponse | PerfilResponse): string | null {
  return response.nombreCompleto?.trim() ? response.nombreCompleto.trim() : null
}

/** Perfil a partir de una respuesta; con `previo`, conserva lo que la respuesta no trae. */
function perfilDe(response: LoginResponse | PerfilResponse, previo: PerfilSesion | null): PerfilSesion {
  return {
    nombreCompleto: nombreDeRespuesta(response) ?? previo?.nombreCompleto ?? null,
    rol: rolDeRespuesta(response) ?? previo?.rol ?? null,
    inactividadMinutos: minutosDeRespuesta(response) ?? previo?.inactividadMinutos ?? null,
  }
}

function mismoUsuario(a: AuthUser | null, b: AuthUser | null): boolean {
  return a?.username === b?.username && a?.nombreCompleto === b?.nombreCompleto && a?.rol === b?.rol
}

// Token de una sesión cerrada al arrancar por inactividad: se revoca en el servidor tras montar.
let tokenPorRevocarAlArrancar: string | null = null

/**
 * Estado inicial. Si el último uso registrado supera el límite de inactividad (por ejemplo, un equipo
 * que estuvo suspendido), la sesión se cierra antes de montar ninguna página, para que no salga
 * ninguna consulta clínica con ese token (CA-06).
 */
function estadoInicial(): AuthUser | null {
  const token = getToken()
  if (!token) return null
  const perfil = getPerfil()
  const minutos = minutosInactividad(perfil?.inactividadMinutos)
  const ultima = leerUltimaActividad()
  if (ultima !== null && Date.now() - ultima >= minutos * 60_000) {
    tokenPorRevocarAlArrancar = token
    clearToken()
    limpiarActividad()
    guardarMotivoCierre({ motivo: 'inactividad', minutos })
    return null
  }
  if (ultima === null) registrarActividad()
  return userFrom(token, perfil)
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient()
  // Antes que estadoInicial, que borra la cookie si el token ya venció.
  const [ultimaCuenta, setUltimaCuenta] = useState(cuentaActual)
  const [user, setUser] = useState<AuthUser | null>(estadoInicial)
  const [huboSesion, setHuboSesion] = useState(() => user !== null || esPaginaRecuperada())
  const [inactividadMinutos, setInactividadMinutos] = useState(() =>
    minutosInactividad(getPerfil()?.inactividadMinutos),
  )
  // Se actualiza en el acto (no en un efecto) para que un 401 o un aviso de otra pestaña que llegue
  // justo después de cerrar no vuelva a guardar un motivo.
  const sesionActiva = useRef(user !== null)
  const renovacionEnCurso = useRef<Promise<boolean> | null>(null)

  const aplicarSesion = useCallback((token: string, perfil: PerfilSesion) => {
    setToken(token, perfil)
    setInactividadMinutos(minutosInactividad(perfil.inactividadMinutos))
    const nuevo = userFrom(token, perfil)
    sesionActiva.current = nuevo !== null
    setUser((actual) => (mismoUsuario(actual, nuevo) ? actual : nuevo))
    if (nuevo) {
      setHuboSesion(true)
      setUltimaCuenta(nuevo.username)
    }
    return nuevo
  }, [])

  const cerrar = useCallback(
    (cierre: CierreRegistrado, opciones: { avisarServidor: boolean; anunciar: boolean }) => {
      const habiaSesion = sesionActiva.current
      sesionActiva.current = false
      const token = getToken()
      if (opciones.avisarServidor && token) {
        // Mejor esfuerzo: sin red o con el token ya revocado, el cierre local sigue adelante.
        cerrarSesionEnServidor(token).catch(() => undefined)
      }
      clearToken()
      limpiarActividad()
      // Nada de la cuenta anterior queda en memoria para el siguiente usuario del equipo (CA-05).
      void queryClient.cancelQueries()
      queryClient.clear()
      if (habiaSesion) {
        guardarMotivoCierre(cierre)
        if (opciones.anunciar) anunciarCierre(cierre)
      }
      // Quien cierra a mano ya terminó: el carné que dejó abierto no se retoma, tampoco con su cuenta.
      if (cierre.motivo === 'manual') setUltimaCuenta(null)
      setUser(null)
    },
    [queryClient],
  )

  const logout = useCallback(
    (motivo: MotivoCierre = 'manual') => {
      const cierre: CierreRegistrado =
        motivo === 'inactividad' ? { motivo, minutos: inactividadMinutos } : { motivo }
      // Con el token caducado o revocado no hay nada que revocar en el servidor.
      const avisarServidor = motivo === 'manual' || motivo === 'inactividad'
      cerrar(cierre, { avisarServidor, anunciar: true })
    },
    [cerrar, inactividadMinutos],
  )

  const setSession = useCallback(
    (response: LoginResponse) => {
      // Una cuenta nueva no hereda la caché de la anterior.
      queryClient.clear()
      const ahora = Date.now()
      registrarActividad(ahora)
      // El token recién emitido cuenta como la última renovación (ver useInactivityLogout).
      registrarIntentoRenovacion(ahora)
      return aplicarSesion(response.token, perfilDe(response, null))
    },
    [queryClient, aplicarSesion],
  )

  const renovarSesion = useCallback((): Promise<boolean> => {
    if (renovacionEnCurso.current) return renovacionEnCurso.current
    registrarIntentoRenovacion()
    const promesa = renovarToken()
      .then((response) => {
        // Si la sesión se cerró mientras tanto, el token nuevo se descarta.
        if (!sesionActiva.current || !getToken() || !response?.token) return false
        aplicarSesion(response.token, perfilDe(response, getPerfil()))
        return true
      })
      // Un 401 ya lo atiende el interceptor; un fallo de red se reintenta con la siguiente actividad.
      .catch(() => false)
      .finally(() => {
        renovacionEnCurso.current = null
      })
    renovacionEnCurso.current = promesa
    return promesa
  }, [aplicarSesion])

  // Un 401 de cualquier consulta cierra la sesión con su motivo (expirada o revocada).
  useEffect(() => {
    setUnauthorizedHandler((motivo, mensaje) =>
      cerrar({ motivo, mensaje }, { avisarServidor: false, anunciar: true }),
    )
    return () => setUnauthorizedHandler(null)
  }, [cerrar])

  // Cierre hecho en otra pestaña: esta cierra también, sin volver a avisar al servidor.
  useEffect(
    () =>
      escucharCierreEnOtraPestana((cierre) => {
        if (sesionActiva.current) cerrar(cierre, { avisarServidor: false, anunciar: false })
      }),
    [cerrar],
  )

  // Al arrancar: revoca el token de una sesión cerrada por inactividad y refresca rol y nombre con
  // /auth/me (el servidor manda; un token revocado responde 401 y cierra la sesión).
  useEffect(() => {
    const pendiente = tokenPorRevocarAlArrancar
    tokenPorRevocarAlArrancar = null
    if (pendiente) cerrarSesionEnServidor(pendiente).catch(() => undefined)

    const token = getToken()
    if (!token) return
    let vigente = true
    obtenerPerfil()
      .then((perfil) => {
        const actual = getToken()
        if (!vigente || !actual || !sesionActiva.current) return
        aplicarSesion(actual, perfilDe(perfil, getPerfil()))
      })
      .catch(() => undefined)
    return () => {
      vigente = false
    }
  }, [aplicarSesion])

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: !!user,
        huboSesion,
        ultimaCuenta,
        inactividadMinutos,
        setSession,
        logout,
        renovarSesion,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}
