import { Link } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { DownloadIcon, Trash2Icon } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { ConfirmDeleteDialog } from '@/components/shared/ConfirmDeleteDialog'
import { DataTable, type Column } from '@/components/shared/DataTable'
import { ErrorCampo } from '@/components/shared/ErrorCampo'
import { LeyendaObligatorios } from '@/components/shared/LeyendaObligatorios'
import { PageHeader } from '@/components/shared/PageHeader'
import { useCronometraje } from '@/hooks/use-cronometraje'
import {
  MOTIVOS_ANULACION,
  aCsv,
  anularMedicion,
  borrarCronometraje,
  continuarMediciones,
  medianaMs,
  prepararSesion,
  type EstadoCronometraje,
  type Medicion,
} from '@/lib/cronometraje'
import {
  separarCasos,
  sesionSchema,
  sinCeros,
  type SesionFormValues,
} from '../cronometraje-schemas'

type FilaMedicion = Medicion & { indice: number }

function segundos(ms: number) {
  return (ms / 1000).toFixed(2)
}

function exportarCsv(mediciones: Medicion[]) {
  const hoy = new Date()
  const mes = String(hoy.getMonth() + 1).padStart(2, '0')
  const dia = String(hoy.getDate()).padStart(2, '0')
  const url = URL.createObjectURL(new Blob([aCsv(mediciones)], { type: 'text/csv;charset=utf-8' }))
  const enlace = document.createElement('a')
  enlace.href = url
  enlace.download = `cronometraje-${hoy.getFullYear()}-${mes}-${dia}.csv`
  enlace.click()
  // Se libera después: la descarga ya empezó.
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

/**
 * Pantalla de quien evalúa (LINEAMIENTOS §7, punto 1; Anexo 7). Solo existe con VITE_CRONOMETRAJE. No guarda
 * ni muestra datos del estudiante: solo el código de la persona evaluada y el número del caso.
 */
export function CronometrajePage() {
  const estado = useCronometraje()
  const { participante, pendientes, mediciones } = estado
  const validas = mediciones.filter((m) => m.anulada === null)
  const mediana = medianaMs(mediciones)
  const personas = [...new Set(mediciones.map((m) => m.participante))]

  return (
    <div className="space-y-6">
      <PageHeader
        title="Cronometraje"
        action={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="outline"
              onClick={() => exportarCsv(mediciones)}
              disabled={mediciones.length === 0}
            >
              <DownloadIcon /> Exportar CSV
            </Button>
            <ConfirmDeleteDialog
              trigger={
                <Button variant="outline" disabled={participante === null && mediciones.length === 0}>
                  <Trash2Icon /> Borrar todo
                </Button>
              }
              title="Borrar todas las mediciones"
              description="Exporte antes el CSV: no se puede recuperar."
              confirmLabel="Borrar todo"
              onConfirm={borrarCronometraje}
            />
          </div>
        }
      />
      <p className="text-sm text-muted-foreground">
        Las mediciones se guardan solo en este navegador. Exporte el archivo en cada equipo.
      </p>

      {participante === null || pendientes.length === 0 ? (
        <FormularioSesion usados={mediciones.map((m) => m.caso)} />
      ) : (
        <SesionPreparada estado={estado} />
      )}

      <Card>
        <CardHeader>
          <CardTitle>Mediciones</CardTitle>
          <CardDescription>
            {mediana === null
              ? 'Todavía no hay consultas válidas.'
              : `Mediana de ${validas.length} ${validas.length === 1 ? 'consulta válida' : 'consultas válidas'}: ${segundos(mediana)} s`}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {personas.length > 0 && (
            <ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
              {personas.map((persona) => {
                const cuantas = validas.filter((m) => m.participante === persona).length
                return (
                  <li key={persona}>
                    Persona {persona}: {cuantas} {cuantas === 1 ? 'válida' : 'válidas'}
                  </li>
                )
              })}
            </ul>
          )}
          <DataTable
            columns={COLUMNAS}
            data={mediciones.map((m, indice) => ({ ...m, indice }))}
            emptyMessage="No hay mediciones en este navegador."
            rowActions={(fila) => <AnularFila fila={fila} />}
          />
        </CardContent>
      </Card>
    </div>
  )
}

const COLUMNAS: Column<FilaMedicion>[] = [
  { header: 'N.º', cell: (fila) => fila.indice + 1 },
  { header: 'Persona', cell: (fila) => fila.participante },
  { header: 'Caso', cell: (fila) => fila.caso },
  { header: 'Tiempo (s)', cell: (fila) => (fila.tiempoMs === null ? '—' : segundos(fila.tiempoMs)) },
  { header: 'Estado', cell: (fila) => (fila.anulada ? `Anulada: ${fila.anulada}` : 'Válida') },
]

/** El motivo se elige de una lista fija: en un texto libre cabría un nombre. */
function AnularFila({ fila }: { fila: FilaMedicion }) {
  if (fila.anulada) return null
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          aria-label={`Anular la medición ${fila.indice + 1}, caso ${fila.caso}`}
        >
          Anular
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        {MOTIVOS_ANULACION.map((motivo) => (
          <DropdownMenuItem key={motivo} onSelect={() => anularMedicion(fila.indice, motivo)}>
            {motivo}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

function SesionPreparada({ estado }: { estado: EstadoCronometraje }) {
  const { participante, pendientes, armada, enCurso, mediciones } = estado
  const caso = pendientes[0]
  const yaMidio = mediciones.some((m) => m.participante === participante)

  return (
    <Card>
      <CardHeader>
        <CardTitle>Persona {participante}</CardTitle>
        <CardDescription>Casos que faltan, en orden: {pendientes.join(', ')}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {enCurso ? (
          <p>Midiendo el caso {caso}. Termina cuando se ven los datos críticos.</p>
        ) : armada ? (
          <>
            <p>Listo para el caso {caso}. Vaya a Inicio y entregue el caso a la persona.</p>
            <Button asChild>
              <Link to="/inicio">Ir a Inicio</Link>
            </Button>
          </>
        ) : yaMidio ? (
          <>
            <p>Medición detenida.</p>
            <Button onClick={continuarMediciones}>Continuar con el caso {caso}</Button>
          </>
        ) : (
          <>
            <p>
              Haga ahora la consulta de práctica, con un caso que no esté en la lista. No se mide.
            </p>
            <Button onClick={continuarMediciones}>Comenzar las mediciones</Button>
          </>
        )}
      </CardContent>
    </Card>
  )
}

function FormularioSesion({ usados }: { usados: string[] }) {
  const form = useForm<SesionFormValues>({
    resolver: zodResolver(sesionSchema(usados)),
    defaultValues: { participante: '', casos: '' },
  })
  const { errors } = form.formState

  return (
    <Card>
      <CardHeader>
        <CardTitle>Preparar a una persona</CardTitle>
        <CardDescription>
          Use su código de participante, nunca su nombre ni la matrícula de un estudiante.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form
          onSubmit={form.handleSubmit(({ participante, casos }) =>
            prepararSesion(sinCeros(participante), separarCasos(casos)),
          )}
          className="max-w-md space-y-4"
          noValidate
        >
          <LeyendaObligatorios />
          <div className="space-y-2">
            <Label htmlFor="cronometraje-persona" required>
              Código de la persona
            </Label>
            <Input
              id="cronometraje-persona"
              inputMode="numeric"
              autoComplete="off"
              aria-invalid={!!errors.participante}
              aria-describedby={errors.participante ? 'cronometraje-persona-error' : undefined}
              {...form.register('participante')}
            />
            <ErrorCampo id="cronometraje-persona-error" mensaje={errors.participante?.message} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="cronometraje-casos" required>
              Casos, en el orden del sorteo
            </Label>
            <Input
              id="cronometraje-casos"
              autoComplete="off"
              placeholder="12, 5, 8"
              aria-invalid={!!errors.casos}
              aria-describedby={errors.casos ? 'cronometraje-casos-error' : undefined}
              {...form.register('casos')}
            />
            <ErrorCampo id="cronometraje-casos-error" mensaje={errors.casos?.message} />
          </div>
          <Button type="submit">Preparar</Button>
        </form>
      </CardContent>
    </Card>
  )
}
