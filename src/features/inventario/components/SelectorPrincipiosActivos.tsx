import { useEffect, useState } from 'react'
import { XIcon } from 'lucide-react'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Combobox } from '@/components/ui/combobox'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { ErrorCampo } from '@/components/shared/ErrorCampo'
import { ErrorCarga } from '@/components/shared/ErrorCarga'
import { useTiposMedicamento } from '@/features/catalogos/hooks/useTiposMedicamento'
import { isApiError } from '@/lib/api-client'
import { getErrorMessage } from '@/lib/form-errors'
import { useCrearPrincipioActivo, usePrincipiosActivos } from '../hooks/usePrincipiosActivos'
import type { ReferenciaCatalogo } from '../types'
import { GruposTerapeuticosField } from './GruposTerapeuticosField'

type SelectorPrincipiosActivosProps = {
  id: string
  value: number[]
  onChange: (ids: number[]) => void
  /** Los que el medicamento ya tiene: se ven con su nombre aunque el catálogo no haya cargado. */
  iniciales?: ReferenciaCatalogo[]
  error?: string
  /** Avisa de si hay un principio activo nuevo escrito y sin agregar, para no guardar sin él. */
  onAltaSinTerminar?: (sinTerminar: boolean) => void
}

/** Mismo texto que el 400 de B03. */
const FALTA_GRUPO =
  'Elija al menos un grupo terapéutico o marque que el principio activo no pertenece a ninguno. Si falta un grupo, el sistema no podrá alertar de sus contraindicaciones.'

/** Principios activos de un medicamento (RF-04, D-13). No propone ninguno: los indica almacén según el envase. */
export function SelectorPrincipiosActivos({
  id,
  value,
  onChange,
  iniciales = [],
  error,
  onAltaSinTerminar,
}: SelectorPrincipiosActivosProps) {
  const { data, isError, error: errorCarga, refetch, isFetching } = usePrincipiosActivos()
  const crearMutation = useCrearPrincipioActivo()
  // Misma consulta que GruposTerapeuticosField: sin la lista a la vista no se puede declarar que no hay grupo.
  const { data: gruposDelCatalogo } = useTiposMedicamento()
  // null = todavía no se abrió; al cerrarlo, el foco vuelve al botón que lo abrió.
  const [creando, setCreando] = useState<boolean | null>(null)
  const [nombre, setNombre] = useState('')
  const [grupos, setGrupos] = useState<number[]>([])
  const [sinGrupo, setSinGrupo] = useState(false)
  const [errorNombre, setErrorNombre] = useState<string>()
  const [errorGrupos, setErrorGrupos] = useState<string>()

  const catalogo = data ?? []
  const nombres = new Map([...iniciales, ...catalogo].map((p) => [p.id, p.nombre]))
  // Mientras se guarda el nuevo no se cambia la selección: al terminar se añade a la que había.
  const guardando = crearMutation.isPending

  const altaSinTerminar = creando === true && (nombre.trim() !== '' || grupos.length > 0 || sinGrupo)
  useEffect(() => {
    onAltaSinTerminar?.(altaSinTerminar)
    return () => onAltaSinTerminar?.(false)
  }, [altaSinTerminar, onAltaSinTerminar])

  function cerrar() {
    setCreando(false)
    setNombre('')
    setGrupos([])
    setSinGrupo(false)
    setErrorNombre(undefined)
    setErrorGrupos(undefined)
  }

  function elegirGrupos(ids: number[]) {
    setGrupos(ids)
    if (ids.length > 0) setSinGrupo(false)
    setErrorGrupos(undefined)
  }

  function declararSinGrupo(marcado: boolean) {
    setSinGrupo(marcado)
    if (marcado) setGrupos([])
    setErrorGrupos(undefined)
  }

  async function crear() {
    if (guardando) return
    const limpio = nombre.trim()
    const falloNombre =
      limpio === ''
        ? 'Escriba el nombre del principio activo.'
        : limpio.length > 150
          ? 'El nombre admite como máximo 150 caracteres; acórtelo.'
          : undefined
    const falloGrupos = sinGrupo || grupos.length > 0 ? undefined : FALTA_GRUPO
    setErrorNombre(falloNombre)
    setErrorGrupos(falloGrupos)
    if (falloNombre || falloGrupos) return
    try {
      const nuevo = await crearMutation.mutateAsync(
        sinGrupo
          ? { nombre: limpio, sinGrupoTerapeutico: true }
          : { nombre: limpio, gruposTerapeuticosIds: grupos },
      )
      onChange([...value, nuevo.id])
      cerrar()
    } catch (e) {
      // Sin errores de campo, el 400 y el 404 son de los grupos (contratos §4). El 409 y lo demás, junto al nombre.
      const esDeGrupos = isApiError(e) && !e.fieldErrors?.length && (e.status === 400 || e.status === 404)
      if (esDeGrupos) setErrorGrupos(getErrorMessage(e))
      else setErrorNombre(getErrorMessage(e))
    }
  }

  return (
    <div className="space-y-2">
      <Label htmlFor={id} required>
        Principio activo
      </Label>
      <Combobox
        id={id}
        options={catalogo
          .filter((p) => !value.includes(p.id))
          .map((p) => ({ value: String(p.id), label: p.nombre }))}
        value=""
        onChange={(v) => onChange([...value, Number(v)])}
        placeholder={value.length > 0 ? 'Agregar otro principio activo' : 'Seleccione el principio activo'}
        searchPlaceholder="Buscar principio activo…"
        emptyText="No está en la lista. Ciérrela y pulse «No está en la lista»."
        disabled={data === undefined || guardando}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${id}-error` : `${id}-ayuda`}
      />
      <p id={`${id}-ayuda`} className="text-xs text-muted-foreground">
        Cópielo del envase o de la ficha del medicamento. El sistema lo usa para comprobar alergias y
        contraindicaciones.
      </p>
      {isError && (
        <ErrorCarga
          error={errorCarga}
          contexto="No se pudieron cargar los principios activos"
          onReintentar={() => void refetch()}
          reintentando={isFetching}
        />
      )}
      {value.length > 0 && (
        <ul aria-label="Principios activos elegidos" className="flex flex-wrap gap-2">
          {value.map((p) => (
            <li key={p} className="max-w-full">
              <Badge variant="secondary" className="max-w-full gap-1 text-left whitespace-normal">
                {nombres.get(p) ?? 'Sin nombre'}
                <button
                  type="button"
                  aria-label={`Quitar ${nombres.get(p) ?? 'principio activo'}`}
                  disabled={guardando}
                  onClick={() => {
                    onChange(value.filter((otro) => otro !== p))
                    // Este botón desaparece: sin esto, con teclado se perdería el sitio.
                    document.getElementById(id)?.focus()
                  }}
                  className="rounded-full p-0.5 outline-none focus-visible:bg-background focus-visible:text-foreground"
                >
                  <XIcon className="size-3" />
                </button>
              </Badge>
            </li>
          ))}
        </ul>
      )}
      <ErrorCampo id={`${id}-error`} mensaje={error} />

      {/* Sin <form>: iría dentro del formulario del medicamento. */}
      {creando ? (
        <div role="group" aria-label="Nuevo principio activo" className="space-y-4 rounded-md border p-4">
          <div className="space-y-2">
            <Label htmlFor={`${id}-nuevo-nombre`} required>
              Nombre del principio activo
            </Label>
            <Input
              id={`${id}-nuevo-nombre`}
              autoFocus
              autoComplete="off"
              value={nombre}
              onChange={(e) => {
                setNombre(e.target.value)
                setErrorNombre(undefined)
              }}
              onKeyDown={(e) => {
                if (e.key !== 'Enter' || e.nativeEvent.isComposing) return
                e.preventDefault()
                void crear()
              }}
              aria-invalid={Boolean(errorNombre)}
              aria-describedby={errorNombre ? `${id}-nuevo-nombre-error` : `${id}-nuevo-nombre-ayuda`}
            />
            <ErrorCampo id={`${id}-nuevo-nombre-error`} mensaje={errorNombre} />
            <p id={`${id}-nuevo-nombre-ayuda`} className="text-xs text-muted-foreground">
              Revise el nombre y los grupos: después no se pueden corregir aquí.
            </p>
          </div>

          <GruposTerapeuticosField
            legend="Grupos terapéuticos a los que pertenece"
            value={grupos}
            onChange={elegirGrupos}
            error={errorGrupos}
          />

          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <Checkbox
                id={`${id}-sin-grupo`}
                checked={sinGrupo}
                onCheckedChange={(marcado) => declararSinGrupo(marcado === true)}
                disabled={gruposDelCatalogo === undefined}
                aria-describedby={`${id}-sin-grupo-ayuda`}
              />
              <Label htmlFor={`${id}-sin-grupo`} className="cursor-pointer">
                No pertenece a ningún grupo terapéutico
              </Label>
            </div>
            <p id={`${id}-sin-grupo-ayuda`} className="text-xs text-muted-foreground">
              Muchas alertas clínicas se definen por grupo. Si falta uno, el sistema no avisará de lo que ese
              grupo contraindica. Si el grupo no está en la lista, cancele y créelo antes en Catálogos &gt;
              Grupos terapéuticos. Marque que no pertenece a ninguno solo si lo comprobó.
            </p>
          </div>

          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" size="sm" onClick={cerrar} disabled={guardando}>
              Cancelar
            </Button>
            <Button type="button" size="sm" onClick={() => void crear()} disabled={guardando}>
              {guardando ? 'Guardando…' : 'Crear y elegir'}
            </Button>
          </div>
        </div>
      ) : (
        // Sin el catálogo no se sabe si ya existe.
        <Button
          type="button"
          variant="link"
          size="sm"
          className="px-0"
          autoFocus={creando === false}
          onClick={() => setCreando(true)}
          disabled={data === undefined}
        >
          No está en la lista
        </Button>
      )}
    </div>
  )
}
