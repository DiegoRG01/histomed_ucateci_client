import { useRef, type ReactNode } from "react"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"

type ConfirmDeleteDialogProps = {
  trigger: ReactNode
  title: string
  description: string
  onConfirm: () => void
  isPending?: boolean
  confirmLabel?: string
  pendingLabel?: string
  /** Botón que cierra el diálogo sin hacer nada; cámbielo si la acción misma es cancelar algo. */
  cancelLabel?: string
  /** Estilo del botón de confirmar; "default" para acciones que no quitan nada (por ejemplo, reactivar). */
  confirmVariant?: "destructive" | "default"
}

function ConfirmDeleteDialog({
  trigger,
  title,
  description,
  onConfirm,
  isPending = false,
  confirmLabel = "Desactivar",
  pendingLabel = "Desactivando…",
  cancelLabel = "Cancelar",
  confirmVariant = "destructive",
}: ConfirmDeleteDialogProps) {
  const boton = useRef<HTMLButtonElement>(null)
  /** Diálogo desde el que se abrió esta confirmación, si lo hay. */
  const dialogo = useRef<HTMLElement | null>(null)

  return (
    <AlertDialog>
      <AlertDialogTrigger ref={boton} asChild>
        {trigger}
      </AlertDialogTrigger>
      <AlertDialogContent
        onOpenAutoFocus={() => {
          dialogo.current = boton.current?.closest<HTMLElement>("[role=dialog]") ?? null
        }}
        // Dentro de otro diálogo, si el botón que abrió este ya no está o quedó desactivado, el foco caería fuera
        // y con el teclado no se podría volver a entrar.
        onCloseAutoFocus={(evento) => {
          const padre = dialogo.current
          if (!padre?.isConnected || (boton.current && !boton.current.disabled)) return
          evento.preventDefault()
          // Al terminar el cierre, cuando el diálogo de atrás ya vuelve a guardar el foco.
          queueMicrotask(() => padre.focus())
        }}
      >
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription>{description}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isPending}>{cancelLabel}</AlertDialogCancel>
          <AlertDialogAction
            variant={confirmVariant}
            onClick={onConfirm}
            disabled={isPending}
          >
            {isPending ? pendingLabel : confirmLabel}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}

export { ConfirmDeleteDialog }
export type { ConfirmDeleteDialogProps }
