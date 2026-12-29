import { useEffect, useState } from 'react'
import { HeartPulseIcon, InfoIcon } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { borrarMotivoCierre, leerMotivoCierre, type CierreRegistrado } from '@/lib/sesion'
import { LoginForm } from './LoginForm'

/** Explica por qué terminó la sesión anterior (CA-05, B6). */
function textoDelCierre(cierre: CierreRegistrado): string {
  // Ante un 401, el servidor sabe la causa exacta (duración máxima, cuenta desactivada, etc.).
  if ((cierre.motivo === 'expirada' || cierre.motivo === 'revocada') && cierre.mensaje) {
    return cierre.mensaje
  }
  switch (cierre.motivo) {
    case 'inactividad': {
      const minutos = cierre.minutos ?? 15
      return `Su sesión se cerró tras ${minutos} ${minutos === 1 ? 'minuto' : 'minutos'} sin actividad. Inicie sesión de nuevo para continuar.`
    }
    case 'expirada':
      return 'Su sesión expiró. Inicie sesión de nuevo para continuar.'
    case 'revocada':
      return 'Su sesión se cerró porque se cerró desde otro equipo o administración cambió su cuenta. Inicie sesión de nuevo; si no puede entrar, pida ayuda a administración.'
    case 'manual':
      return 'Cerró la sesión correctamente.'
  }
}

/** Nombre del sistema: franja superior en pantallas estrechas y mitad izquierda en las anchas. */
function Marca() {
  return (
    <header className="relative flex items-center overflow-hidden bg-linear-to-br from-sidebar to-primary px-6 py-5 text-white lg:w-1/2 lg:px-16 lg:py-12">
      <div className="relative flex items-center gap-4 lg:max-w-md lg:flex-col lg:items-start lg:gap-6">
        <span
          aria-hidden="true"
          className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-secondary text-secondary-foreground lg:size-16"
        >
          <HeartPulseIcon className="size-7 lg:size-9" />
        </span>
        <div>
          <p className="text-2xl font-bold lg:text-4xl">HistoMed UCATECI</p>
          <p className="text-sm lg:mt-3 lg:text-lg">
            Historias clínicas y dispensario médico para estudiantes de la Universidad Católica del Cibao.
          </p>
        </div>
      </div>
      <svg
        aria-hidden="true"
        viewBox="0 0 600 120"
        fill="none"
        className="absolute inset-x-0 bottom-10 hidden w-full text-white/20 lg:block"
      >
        <path
          d="M0 70h190l14-22 16 22h26l16-56 24 100 18-60 10 16h286"
          stroke="currentColor"
          strokeWidth="3"
          strokeLinejoin="round"
        />
      </svg>
    </header>
  )
}

export function LoginPage() {
  // Se lee una sola vez y se borra al montar, para que recargar la página no lo repita.
  const [cierre] = useState(leerMotivoCierre)
  useEffect(() => {
    borrarMotivoCierre()
  }, [])

  return (
    <div className="flex min-h-svh flex-col bg-page lg:flex-row">
      <Marca />
      <main className="flex flex-1 items-start justify-center p-4 py-8 lg:items-center">
        <Card className="w-full max-w-sm">
          <CardHeader>
            <CardTitle className="text-xl">
              <h1>Iniciar sesión</h1>
            </CardTitle>
            <CardDescription>
              Ingrese con su nombre de usuario y contraseña. Si le crearon la cuenta como estudiante, su nombre de
              usuario es su matrícula.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {cierre ? (
              <div
                role="status"
                className="flex gap-2 rounded-md border border-primary/30 bg-primary/5 p-3 text-sm text-foreground"
              >
                <InfoIcon className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
                <p>{textoDelCierre(cierre)}</p>
              </div>
            ) : null}
            <LoginForm />
          </CardContent>
        </Card>
      </main>
    </div>
  )
}
