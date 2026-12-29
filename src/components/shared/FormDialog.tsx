import { useRef, type ReactNode } from "react"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"

type FormDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  description?: string
  children: ReactNode
}

function FormDialog({
  open,
  onOpenChange,
  title,
  description,
  children,
}: FormDialogProps) {
  const abiertoDesde = useRef<HTMLElement | null>(null)

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {/* Un formulario largo se desplaza dentro del diálogo: sus botones no quedan fuera de la pantalla. */}
      <DialogContent
        className="max-h-[85vh] overflow-y-auto"
        // Radix solo devuelve el foco a un DialogTrigger, y aquí el botón que abre está fuera.
        onOpenAutoFocus={() => {
          abiertoDesde.current = document.activeElement as HTMLElement | null
        }}
        onCloseAutoFocus={(evento) => {
          if (!abiertoDesde.current?.isConnected) return
          evento.preventDefault()
          abiertoDesde.current.focus()
        }}
        // Sin descripción, Radix apuntaría a un texto que no existe.
        {...(description ? {} : { "aria-describedby": undefined })}
      >
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          {description && <DialogDescription>{description}</DialogDescription>}
        </DialogHeader>
        {children}
      </DialogContent>
    </Dialog>
  )
}

export { FormDialog }
export type { FormDialogProps }
