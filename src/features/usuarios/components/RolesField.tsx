import { useId, type Ref } from 'react'

import { Checkbox } from '@/components/ui/checkbox'
import { MarcaObligatorio } from '@/components/ui/label'
import { ErrorCampo } from '@/components/shared/ErrorCampo'
import { cn } from '@/lib/utils'
import { ROLES, ROL_ETIQUETAS, type Role } from '@/types/role'

type RolesFieldProps = {
  value: readonly Role[]
  onChange: (roles: Role[]) => void
  onBlur?: () => void
  error?: string
  /** La cuenta es la de quien inició sesión: sus roles se ven, pero no se pueden cambiar. */
  esCuentaPropia?: boolean
  /** Primera casilla: recibe el foco si no se marcó ninguna. */
  ref?: Ref<HTMLButtonElement>
}

/** Casillas de los roles de una cuenta (RF-07, D-17): uno o varios, en cualquier combinación. */
export function RolesField({ value, onChange, onBlur, error, esCuentaPropia = false, ref }: RolesFieldProps) {
  const ayudaId = useId()
  const errorId = useId()
  const descritoPor = error ? `${ayudaId} ${errorId}` : ayudaId

  return (
    <fieldset className="space-y-2" aria-describedby={descritoPor}>
      <legend className={cn('flex items-center gap-1 text-sm font-medium', error && 'text-destructive')}>
        Roles
        <MarcaObligatorio />
      </legend>
      <div className="grid grid-cols-2 gap-2">
        {ROLES.map((rol, i) => (
          <label key={rol} className="flex items-center gap-2 text-sm">
            <Checkbox
              ref={i === 0 ? ref : undefined}
              checked={value.includes(rol)}
              disabled={esCuentaPropia}
              aria-invalid={!!error}
              aria-describedby={error ? errorId : undefined}
              onBlur={onBlur}
              // Se recorre ROLES: el orden no depende de cuál se marcó primero.
              onCheckedChange={(marcado) =>
                onChange(ROLES.filter((r) => (r === rol ? marcado === true : value.includes(r))))
              }
            />
            {ROL_ETIQUETAS[rol]}
          </label>
        ))}
      </div>
      <p id={ayudaId} className="text-sm text-muted-foreground">
        {esCuentaPropia
          ? 'No puede cambiar sus propios roles. Pida a otro usuario de administración que haga el cambio.'
          : 'Marque uno o varios. La cuenta podrá hacer lo que permita cualquiera de sus roles.'}
      </p>
      <ErrorCampo id={errorId} mensaje={error} />
    </fieldset>
  )
}
