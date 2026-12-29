/**
 * Única ruta a la que se vuelve después de iniciar sesión: la del carné QR. Quien escanea el QR sin
 * sesión pasa por el inicio de sesión y debe llegar al carné, no a su página de inicio. Las demás
 * rutas siguen yendo al inicio del rol.
 */
const PREFIJO_CARNE = '/carne/'

/** `deOtraSesion`: la dirección la dejó abierta una sesión que ya terminó; quien entra ahora no la pidió. */
export type EstadoLogin = { desde?: string; deOtraSesion?: boolean } | null

export function rutaDeRetorno(pathname: string): string | undefined {
  return pathname.startsWith(PREFIJO_CARNE) && pathname.length > PREFIJO_CARNE.length
    ? pathname
    : undefined
}

/**
 * Adónde ir tras entrar. Quien abrió el QR sin sesión llega siempre al carné: si su rol no lo permite, es un intento suyo
 * y queda en la bitácora (RF-08). Si el carné era de otra sesión, solo vuelve quien puede verlo: llevar a los demás
 * registraría a su nombre un acceso denegado que no intentaron.
 */
export function destinoTrasLogin(estado: unknown, puedeVerCarnes: boolean): string {
  const { desde, deOtraSesion } = (estado as EstadoLogin) ?? {}
  if (typeof desde !== 'string' || !rutaDeRetorno(desde)) return '/'
  return deOtraSesion && !puedeVerCarnes ? '/' : desde
}

/**
 * El navegador cargó una página que ya estaba abierta: se recargó o se volvió a ella. Sin sesión, una ruta protegida pasa
 * enseguida a /login, así que solo pudo quedar abierta con la sesión de alguien.
 */
export function esPaginaRecuperada(): boolean {
  const [carga] = performance.getEntriesByType('navigation') as PerformanceNavigationTiming[]
  return carga?.type === 'reload' || carga?.type === 'back_forward'
}
