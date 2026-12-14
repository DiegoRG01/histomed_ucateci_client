import { useEffect, useState } from 'react'
import { InfoIcon } from 'lucide-react'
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

export function LoginPage() {
  // Se lee una sola vez y se borra al montar, para que recargar la página no lo repita.
  const [cierre] = useState(leerMotivoCierre)
  useEffect(() => {
    borrarMotivoCierre()
  }, [])

  return (
    <div className="flex min-h-svh items-center justify-center bg-background p-4">
      <Card className="w-full max-w-sm">
        <CardHeader>
          <CardTitle className="text-primary">HistoMed UCATECI</CardTitle>
          <CardDescription>
            Ingrese con su nombre de usuario y contraseña. Si es estudiante, su nombre de usuario es su
            matrícula.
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
    </div>
  )
}
