import { Link } from "react-router-dom"
import { ShieldXIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import { useAuth } from "@/features/auth/hooks/useAuth"
import { homePath } from "@/app/permissions"
import { MensajePagina } from "./MensajePagina"

/**
 * Se muestra en el lugar de la página cuando ningún rol de la cuenta tiene permiso. No redirige, así
 * que no puede producir un bucle, y la página prohibida no llega a montarse. Quien hace la
 * única petición, para que el servidor registre el intento, es RoleGuard.
 */
function AccesoDenegado() {
  const { user } = useAuth()
  return (
    <MensajePagina
      icono={<ShieldXIcon className="size-10" />}
      titulo="No tiene permiso para abrir esta página"
      descripcion="Use el menú para ir a sus módulos. Si necesita este acceso, pida a administración que revise sus roles."
      acciones={
        user?.roles.length ? (
          <Button asChild>
            <Link to={homePath(user.roles)}>Ir a mi inicio</Link>
          </Button>
        ) : null
      }
    />
  )
}

export { AccesoDenegado }
