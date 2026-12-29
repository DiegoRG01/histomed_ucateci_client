/**
 * Única ruta a la que se vuelve después de iniciar sesión: la del carné QR. Quien escanea el QR sin
 * sesión pasa por el inicio de sesión y debe llegar al carné, no a su página de inicio. Las demás
 * rutas siguen yendo a la página de inicio de la cuenta.
 */
const PREFIJO_CARNE = '/carne/'

/**
 * `deOtraSesion`: la dirección la dejó abierta una sesión que ya terminó; quien entra ahora quizá no la pidió.
 * `cuenta`: el usuario de esa sesión; vacía si no se sabe o si la cerró a mano.
 */
export type EstadoLogin = { desde?: string; deOtraSesion?: boolean; cuenta?: string | null } | null

export function rutaDeRetorno(pathname: string): string | undefined {
  return pathname.startsWith(PREFIJO_CARNE) && pathname.length > PREFIJO_CARNE.length
    ? pathname
    : undefined
}

/**
 * Adónde ir tras entrar. Quien abrió el QR sin sesión llega siempre al carné: si su cuenta no lo permite, es un intento
 * suyo y queda en la bitácora (RF-08). Si el carné quedó abierto de una sesión anterior, solo vuelve la misma cuenta, y
 * solo si todavía puede verlo: llevar a otra persona le mostraría datos de salud que no pidió y dejaría a su nombre una
 * lectura o un acceso denegado que no intentó.
 */
export function destinoTrasLogin(estado: unknown, usuario: string | undefined, puedeVerCarnes: boolean): string {
  const { desde, deOtraSesion, cuenta } = (estado as EstadoLogin) ?? {}
  if (typeof desde !== 'string' || !rutaDeRetorno(desde)) return '/'
  if (!deOtraSesion) return desde
  return cuenta && cuenta === usuario && puedeVerCarnes ? desde : '/'
}

/**
 * El navegador cargó una página que ya estaba abierta: se recargó o se volvió a ella. Sin sesión, una ruta protegida pasa
 * enseguida a /login, así que solo pudo quedar abierta con la sesión de alguien.
 */
export function esPaginaRecuperada(): boolean {
  const [carga] = performance.getEntriesByType('navigation') as PerformanceNavigationTiming[]
  return carga?.type === 'reload' || carga?.type === 'back_forward'
}
