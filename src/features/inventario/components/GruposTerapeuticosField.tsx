import { useId } from 'react'

import { Checkbox } from '@/components/ui/checkbox'
import { Skeleton } from '@/components/ui/skeleton'
import { ErrorCampo } from '@/components/shared/ErrorCampo'
import { ErrorCarga } from '@/components/shared/ErrorCarga'
import { useTiposMedicamento } from '@/features/catalogos/hooks/useTiposMedicamento'

type GruposTerapeuticosFieldProps = {
  legend?: string
  value: number[]
  onChange: (ids: number[]) => void
  /** Grupos que ya tiene por sus principios activos: se informan, no se marcan. */
  heredados?: string[]
  error?: string
  /** Se ven, pero no se pueden cambiar. */
  disabled?: boolean
}

/**
 * Casillas de grupos terapéuticos (RF-04). Es el nombre en pantalla del catálogo /tipos-medicamento.
 */
export function GruposTerapeuticosField({
  legend = 'Grupos terapéuticos (opcional)',
  value,
  onChange,
  heredados = [],
  error,
  disabled = false,
}: GruposTerapeuticosFieldProps) {
  const errorId = useId()
  const grupos = useTiposMedicamento()

  return (
    <fieldset className="space-y-2" aria-describedby={error ? errorId : undefined}>
      <legend className="text-sm font-medium">{legend}</legend>
      {grupos.isError && (
        <ErrorCarga
          error={grupos.error}
          contexto="No se pudieron cargar los grupos terapéuticos"
          onReintentar={() => void grupos.refetch()}
          reintentando={grupos.isFetching}
        />
      )}
      {grupos.isPending && <Skeleton className="h-9 w-full" />}
      {grupos.data === undefined ? null : grupos.data.length === 0 ? (
        <p className="text-xs text-muted-foreground">
          No hay grupos terapéuticos registrados. Puede crearlos en Catálogos &gt; Grupos terapéuticos.
        </p>
      ) : (
        <div className="grid grid-cols-2 gap-2">
          {grupos.data.map((g) => (
            <label key={g.id} className="flex items-center gap-2 text-sm">
              <Checkbox
                checked={value.includes(g.id)}
                disabled={disabled}
                onCheckedChange={(marcado) =>
                  onChange(marcado === true ? [...value, g.id] : value.filter((id) => id !== g.id))
                }
              />
              {g.nombre}
            </label>
          ))}
        </div>
      )}
      {heredados.length > 0 && (
        <p className="text-xs text-muted-foreground">
          Por su principio activo ya pertenece a: {heredados.join(', ')}.
        </p>
      )}
      <ErrorCampo id={errorId} mensaje={error} />
    </fieldset>
  )
}
