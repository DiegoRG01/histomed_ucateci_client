import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { getErrorMessage } from '@/lib/form-errors'
import { textoListaVacia } from '@/lib/lista-vacia'
import { useEstudiantes } from '../hooks/use-estudiantes'
import { useMedicamentosHabituales } from '../hooks/use-medicamentos-habituales'
import { useMedicoReferencia } from '../hooks/use-medico-referencia'

function Dato({ etiqueta, valor }: { etiqueta: string; valor: string | null | undefined }) {
  return (
    <div className="min-w-0">
      <p className="text-xs text-muted-foreground uppercase">{etiqueta}</p>
      <p className="text-sm font-medium break-words">{valor || '—'}</p>
    </div>
  )
}

/**
 * Resto de la historia clínica (identificación, seguro, medicamentos habituales y médico de
 * referencia). Se conserva tal cual por decisión del usuario; solo va debajo de los datos críticos.
 */
export function OtrosDatosHistoriaCard({ estudianteId }: { estudianteId: number }) {
  const estudiante = useEstudiantes.useGetById(estudianteId)
  const medicamentos = useMedicamentosHabituales(estudianteId).useList()
  const medico = useMedicoReferencia(estudianteId)

  const cargando = estudiante.isLoading || medicamentos.isLoading || medico.isLoading
  const errorConsulta = estudiante.error ?? medicamentos.error ?? medico.error
  const hayDatos =
    estudiante.data !== undefined && medicamentos.data !== undefined && medico.data !== undefined

  function reintentar() {
    if (estudiante.isError) estudiante.refetch()
    if (medicamentos.isError) medicamentos.refetch()
    if (medico.isError) medico.refetch()
  }

  return (
    <Card className="gap-4">
      <CardHeader>
        <CardTitle>Otros datos de la historia clínica</CardTitle>
      </CardHeader>
      <CardContent>
        {cargando ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-10 w-full" />
            ))}
          </div>
        ) : (
          <div className="space-y-6">
            {errorConsulta && (
              <div className="flex flex-wrap items-center gap-3">
                <p className="text-sm text-muted-foreground">
                  {getErrorMessage(
                    errorConsulta,
                    hayDatos ? 'No se pudieron actualizar estos datos' : 'No se pudieron cargar estos datos',
                  )}
                </p>
                <Button variant="outline" size="sm" onClick={reintentar}>
                  Reintentar
                </Button>
              </div>
            )}
            {hayDatos && (
              <>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  <Dato etiqueta="Cédula" valor={estudiante.data?.cedula} />
                  <Dato etiqueta="Correo electrónico" valor={estudiante.data?.email} />
                  <Dato etiqueta="Teléfono" valor={estudiante.data?.telefono} />
                  <Dato etiqueta="Carrera" valor={estudiante.data?.carreraNombre} />
                  <Dato etiqueta="Seguro médico" valor={estudiante.data?.seguroMedicoNombre} />
                  <Dato
                    etiqueta="Médico de referencia"
                    valor={
                      medico.data
                        ? [medico.data.nombre, medico.data.especialidad, medico.data.telefono]
                            .filter(Boolean)
                            .join(' · ')
                        : null
                    }
                  />
                </div>
                <div>
                  <p className="mb-2 text-xs text-muted-foreground uppercase">Medicamentos habituales</p>
                  {medicamentos.data && medicamentos.data.length > 0 ? (
                    <div className="flex flex-wrap gap-1.5">
                      {medicamentos.data.map((m) => (
                        <Badge
                          key={m.id}
                          variant="outline"
                          className="max-w-full break-words whitespace-normal"
                        >
                          {[m.medicamentoNombre, m.dosis, m.frecuencia].filter(Boolean).join(' · ')}
                        </Badge>
                      ))}
                    </div>
                  ) : (
                    <p className="text-sm text-muted-foreground">
                      {textoListaVacia(medicamentos, 'Sin medicamentos habituales registrados.')}
                    </p>
                  )}
                </div>
              </>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  )
}
