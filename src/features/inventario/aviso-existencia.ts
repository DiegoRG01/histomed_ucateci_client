type Datos = {
  tipo: 'ENTRADA' | 'SALIDA'
  nombre: string
  /** Antes del movimiento. */
  estabaEnAlerta: boolean
  /** Después, según el servidor. undefined: no lo informó. */
  enAlerta: boolean | undefined
}

/** Qué decir de la alerta de existencia mínima después de un movimiento (RF-05). null: nada. */
export function avisoExistencia({ tipo, nombre, estabaEnAlerta, enAlerta }: Datos) {
  if (enAlerta === undefined) return null
  if (enAlerta) {
    const texto =
      tipo === 'ENTRADA'
        ? `La entrada no alcanza: el saldo de «${nombre}» sigue igual o inferior a su existencia mínima y la alerta sigue abierta.`
        : `El saldo de «${nombre}» quedó igual o inferior a su existencia mínima. Planifique una entrada.`
    return { nivel: 'alerta' as const, texto }
  }
  if (!estabaEnAlerta) return null
  return {
    nivel: 'resuelta' as const,
    texto: `El saldo de «${nombre}» superó su existencia mínima: la alerta quedó resuelta.`,
  }
}
