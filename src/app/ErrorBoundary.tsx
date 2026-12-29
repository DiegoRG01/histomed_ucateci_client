import { Component, type ReactNode } from 'react'
import { MensajePagina } from '@/components/shared/MensajePagina'
import { Button } from '@/components/ui/button'

/** Último recurso: un error de programación no deja la pantalla en blanco. No registra datos en la consola. */
export class ErrorBoundary extends Component<{ children: ReactNode }, { fallo: boolean }> {
  state = { fallo: false }

  static getDerivedStateFromError() {
    return { fallo: true }
  }

  render() {
    if (!this.state.fallo) return this.props.children
    return (
      <MensajePagina
        titulo="No se pudo mostrar esta página"
        descripcion="Recargue la página para continuar; lo que no haya guardado se perdió. Si el problema se repite, avise a la persona encargada del sistema."
        acciones={
          <>
            <Button onClick={() => window.location.reload()}>Recargar la página</Button>
            <Button variant="outline" asChild>
              <a href="/">Ir al inicio</a>
            </Button>
          </>
        }
      />
    )
  }
}
