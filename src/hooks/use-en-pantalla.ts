import { useEffect, useRef } from 'react'

/**
 * Dice si el componente sigue en pantalla cuando llega una respuesta: si ya se salió, no se navega desde él y
 * un fallo se avisa con un toast, porque su formulario no lo puede mostrar.
 */
export function useEnPantalla() {
  const enPantalla = useRef(false)
  useEffect(() => {
    enPantalla.current = true
    return () => {
      enPantalla.current = false
    }
  }, [])
  return enPantalla
}
