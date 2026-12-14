import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { useAuth } from '../hooks/useAuth'
import { useInactivityLogout } from '../hooks/useInactivityLogout'

/**
 * Cierre de sesión por inactividad con aviso previo (CA-06, RNF-06, B6). Se monta en AppLayout, que
 * solo se muestra con sesión iniciada. Vive en su propio componente para que la cuenta atrás no
 * vuelva a renderizar la página abierta.
 */
export function InactivityWarningDialog() {
  const { inactividadMinutos, logout, renovarSesion } = useAuth()
  const { aviso, segundosRestantes, seguirTrabajando } = useInactivityLogout({
    minutos: inactividadMinutos,
    onTimeout: logout,
    onRenovar: renovarSesion,
  })

  return (
    // El estado lo controla el temporizador; cada botón decide qué hacer (no onOpenChange, que
    // también se dispara al pulsar «Cerrar sesión»).
    <AlertDialog open={aviso}>
      {/* Escape cuenta como «Seguir trabajando». */}
      <AlertDialogContent onEscapeKeyDown={seguirTrabajando}>
        <AlertDialogHeader>
          <AlertDialogTitle>¿Sigue ahí?</AlertDialogTitle>
          <AlertDialogDescription aria-live="polite">
            Su sesión se cerrará en {segundosRestantes}{' '}
            {segundosRestantes === 1 ? 'segundo' : 'segundos'} por inactividad. Si sigue trabajando,
            pulse «Seguir trabajando»; lo que no haya guardado se perderá al cerrarse.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel onClick={() => logout('manual')}>Cerrar sesión</AlertDialogCancel>
          <AlertDialogAction onClick={seguirTrabajando}>Seguir trabajando</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
