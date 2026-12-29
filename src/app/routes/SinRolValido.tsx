import { LogOutIcon, UserXIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { MensajePagina } from '@/components/shared/MensajePagina'
import { useAuth } from '@/features/auth/hooks/useAuth'

/** Pantalla completa para una sesión cuyo token no trae ninguno de los cuatro roles. */
export function SinRolValido() {
  const { logout } = useAuth()
  return (
    <div className="flex min-h-svh items-center justify-center bg-page p-4">
      <MensajePagina
        icono={<UserXIcon className="size-10" />}
        titulo="Su cuenta no tiene un rol válido"
        descripcion="Pida a administración que le asigne al menos un rol y vuelva a iniciar sesión."
        acciones={
          <Button variant="outline" onClick={() => logout('manual')}>
            <LogOutIcon className="size-4" />
            Cerrar sesión
          </Button>
        }
      />
    </div>
  )
}
