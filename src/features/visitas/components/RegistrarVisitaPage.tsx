import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { toast } from 'sonner'

import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { ErrorCarga } from '@/components/shared/ErrorCarga'
import { MensajePagina } from '@/components/shared/MensajePagina'
import { PageHeader } from '@/components/shared/PageHeader'
import { BuscadorEstudiante } from '@/features/estudiantes/components/BuscadorEstudiante'
import { DatosCriticosPanel, DatosCriticosSkeleton } from '@/features/estudiantes/components/DatosCriticosPanel'
import { useDatosCriticos } from '@/features/estudiantes/hooks/use-datos-criticos'
import { isApiError } from '@/lib/api-client'
import { formatFechaHora } from '@/lib/fechas'
import { getErrorMessage } from '@/lib/form-errors'
import { TEXTOS_ALERTA } from '../alerta-clinica'
import { useEnvioConAlertas } from '../hooks/use-envio-con-alertas'
import { useVisitaAbierta } from '../hooks/use-historial-estudiante'
import { useRegistrarVisita, useRegistroEnCurso, type VisitaRegistrada } from '../hooks/use-visitas'
import { ESTADO_VISITA_LABELS } from '../labels'
import { leerId } from '../leer-id'
import type { VisitaRequest } from '../types'
import { AlertaClinicaDialog } from './AlertaClinicaDialog'
import { PasosAtencion } from './PasosAtencion'
import { VisitaForm } from './VisitaForm'

/** Parámetro de la URL: solo el id, nunca el nombre ni la matrícula. */
const PARAM_ESTUDIANTE = 'estudiante'

const TITULO = 'Registrar visita'

type AvisoVisitaAbiertaProps = {
  estudianteId: number
  /** La visita se está guardando o ya se guardó. */
  guardando: boolean
}

/** Avisa de una visita sin finalizar para no duplicarla. No impide registrar otra. */
function AvisoVisitaAbierta({ estudianteId, guardando }: AvisoVisitaAbiertaProps) {
  const { abierta: actual, cargando, error, reintentar, reintentando } = useVisitaAbierta(estudianteId)
  // Mientras se guarda no cambia: la visita recién registrada saldría un instante como si ya hubiera otra.
  const [abierta, setAbierta] = useState(actual)
  if (!guardando && abierta !== actual) setAbierta(actual)

  return (
    <>
      {error && (
        <div className="mb-6">
          <ErrorCarga
            error={error}
            contexto="No se pudo comprobar si el estudiante tiene una visita abierta"
            onReintentar={reintentar}
            reintentando={reintentando}
          />
        </div>
      )}
      {/* Siempre montado: el lector de pantalla anuncia la visita cuando aparece. Si ya se sabía de una, un fallo
          al volver a comprobarlo no la quita. */}
      <div role="status" className="not-empty:mb-6">
        {abierta ? (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-warning bg-warning/10 p-4">
            <p className="text-sm">
              Este estudiante ya tiene una visita {ESTADO_VISITA_LABELS[abierta.estadoVisita].toLowerCase()} del{' '}
              {/* La hora termina en «a. m.» o «p. m.»: sin quitar ese punto saldrían dos. */}
              {formatFechaHora(abierta.fechaHora).replace(/\.$/, '')}.
            </p>
            <Button variant="outline" size="sm" asChild>
              <Link to={`/visitas/${abierta.id}`}>Continuar visita</Link>
            </Button>
          </div>
        ) : !error && (cargando || reintentando) ? (
          <p className="text-sm text-muted-foreground">Comprobando si el estudiante tiene una visita abierta…</p>
        ) : null}
      </div>
    </>
  )
}

function BuscarOtroEstudiante({ destacado = false }: { destacado?: boolean }) {
  return (
    <Button variant={destacado ? 'default' : 'outline'} asChild>
      <Link to="/visitas/nueva">Buscar otro estudiante</Link>
    </Button>
  )
}

/** Datos críticos y, solo con ellos a la vista, el formulario de la visita y su alerta clínica (RF-06, D-03). */
function RegistroVisita({ estudianteId }: { estudianteId: number }) {
  const navigate = useNavigate()
  const datos = useDatosCriticos(estudianteId)
  const registrar = useRegistrarVisita(estudianteId)
  const guardando = registrar.isPending || registrar.isSuccess
  // Se salió del formulario mientras se guardaba y se volvió: la visita todavía no aparece y se duplicaría.
  const guardandoAnterior = useRegistroEnCurso(estudianteId) && !registrar.isPending
  const envio = useEnvioConAlertas<VisitaRequest, VisitaRegistrada>({
    momento: 'REGISTRO_VISITA',
    enviar: registrar.mutateAsync,
    // Si mientras se guardaba se pasó a otra página o a otro estudiante, no se interrumpe lo que se hace allí.
    onExito: ({ visita, atencionIniciada }, sigueAqui) => {
      const siguiente = atencionIniciada ? undefined : 'Pulse «Comenzar la atención» para continuar.'
      toast.success('Visita registrada', {
        description: sigueAqui ? siguiente : TEXTOS_ALERTA.REGISTRO_VISITA.fuera.exito,
      })
      // «Atrás» no vuelve al formulario ya enviado.
      if (sigueAqui) navigate(`/visitas/${visita.id}`, { replace: true })
    },
  })

  // Cuenta también mientras se reintenta: con una lectura fallida ya no se sabe si lo que se ve es lo de ahora.
  const sinActualizar = datos.isError || datos.failureCount > 0
  const noExiste = isApiError(datos.error) && datos.error.status === 404
  if (!datos.data || noExiste) {
    return (
      <>
        <PageHeader title={TITULO} />
        <PasosAtencion pasoActual={noExiste ? 'buscar' : 'datos-criticos'} />
        {datos.isPending ? (
          <DatosCriticosSkeleton />
        ) : (
          <MensajePagina
            titulo={noExiste ? 'No se encontró al estudiante' : 'No se pudieron cargar los datos críticos'}
            descripcion={
              noExiste
                ? 'El estudiante no existe o fue desactivado. Búsquelo por nombre o matrícula.'
                : `${getErrorMessage(datos.error)} Los datos críticos se revisan antes de registrar la visita.`
            }
            acciones={
              <>
                {!noExiste && (
                  <Button variant="outline" onClick={() => void datos.refetch()}>
                    Reintentar
                  </Button>
                )}
                <BuscarOtroEstudiante destacado />
              </>
            }
          />
        )}
      </>
    )
  }

  return (
    <>
      <PageHeader title={TITULO} action={<BuscarOtroEstudiante />} />
      <PasosAtencion pasoActual="registrar" />
      {/* Falló una actualización: no se registra sin los datos críticos de ahora, pero el motivo escrito sigue. */}
      {datos.isError && (
        <ErrorCarga
          error={datos.error}
          contexto="No se pudieron actualizar los datos críticos"
          onReintentar={() => void datos.refetch()}
          reintentando={datos.isFetching}
        />
      )}
      <DatosCriticosPanel
        datos={datos.data}
        sugerenciaSinContactos="Regístrelos desde la historia clínica del estudiante."
        sinActualizar={sinActualizar}
      />
      <div>
        <AvisoVisitaAbierta estudianteId={estudianteId} guardando={guardando} />
        <Card className="gap-4">
          <CardHeader>
            <CardTitle>Datos de la visita</CardTitle>
          </CardHeader>
          <CardContent>
            <VisitaForm
              datos={datos.data}
              guardando={guardando}
              impedimento={
                datos.isError
                  ? 'Para registrar la visita hay que revisar antes los datos críticos: pulse «Reintentar» arriba.'
                  : sinActualizar
                    ? 'Comprobando los datos críticos… Podrá registrar la visita cuando se hayan actualizado.'
                    : guardandoAnterior
                      ? 'Se está guardando una visita de este estudiante. Espere a que termine antes de registrar otra.'
                      : undefined
              }
              aviso={envio.aviso}
              onSubmit={({ motivoConsulta }) => envio.intentar({ estudianteId, motivoConsulta })}
            />
          </CardContent>
        </Card>
      </div>
      {envio.pendiente && (
        <AlertaClinicaDialog
          momento="REGISTRO_VISITA"
          estudiante={{ nombreCompleto: datos.data.nombreCompleto, matricula: datos.data.matricula }}
          alertas={envio.pendiente.alertas}
          nuevas={envio.pendiente.nuevas}
          enviando={envio.enviando}
          error={envio.error}
          errorMotivo={envio.errorMotivo}
          onConfirmar={envio.confirmar}
          onRechazar={envio.rechazar}
        />
      )}
    </>
  )
}

/**
 * Registro de una visita (RF-03) en el orden de la atención (D5): elegir al estudiante, revisar sus datos
 * críticos y escribir el motivo. Con `?estudiante=<id>`, desde la historia clínica, ya viene elegido (D2).
 */
export function RegistrarVisitaPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const estudianteId = leerId(searchParams.get(PARAM_ESTUDIANTE))

  return (
    <div className="space-y-6">
      {estudianteId === undefined ? (
        <>
          <PageHeader title={TITULO} />
          <PasosAtencion pasoActual="buscar" />
          <Card className="gap-4">
            <CardHeader>
              <CardTitle>Estudiante</CardTitle>
              <CardDescription>
                Busque al estudiante por nombre o matrícula para ver sus datos críticos y registrar la visita.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <BuscadorEstudiante
                origen="visita"
                autoFocus
                className="max-w-md"
                onSeleccionar={(estudiante) =>
                  setSearchParams({ [PARAM_ESTUDIANTE]: String(estudiante.id) })
                }
              />
            </CardContent>
          </Card>
        </>
      ) : (
        // La clave reinicia el motivo escrito al pasar de un estudiante a otro sin salir de la página.
        <RegistroVisita key={estudianteId} estudianteId={estudianteId} />
      )}
    </div>
  )
}
