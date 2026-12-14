/**
 * Única ruta a la que se vuelve después de iniciar sesión: la del carné QR. Quien escanea el QR sin
 * sesión pasa por el inicio de sesión y debe llegar al carné, no a su página de inicio. Las demás
 * rutas siguen yendo al inicio del rol.
 */
const PREFIJO_CARNE = '/carne/'

export type EstadoLogin = { desde?: string } | null

export function rutaDeRetorno(pathname: string): string | undefined {
  return pathname.startsWith(PREFIJO_CARNE) && pathname.length > PREFIJO_CARNE.length
    ? pathname
    : undefined
}

export function destinoTrasLogin(estado: unknown): string {
  const desde = (estado as EstadoLogin)?.desde
  return typeof desde === 'string' && rutaDeRetorno(desde) ? desde : '/'
}
