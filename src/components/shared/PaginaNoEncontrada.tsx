import { Link } from "react-router-dom"
import { FileQuestionIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import { useAuth } from "@/features/auth/hooks/useAuth"
import { homePath } from "@/app/permissions"
import { MensajePagina } from "./MensajePagina"

function PaginaNoEncontrada() {
  const { user } = useAuth()
  return (
    <MensajePagina
      icono={<FileQuestionIcon className="size-10" />}
      titulo="Página no encontrada"
      descripcion="La dirección no existe o cambió. Revise el enlace, o vuelva a su inicio y use el menú."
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

export { PaginaNoEncontrada }
