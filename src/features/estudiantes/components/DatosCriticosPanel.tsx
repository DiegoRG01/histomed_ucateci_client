import type { ReactNode } from 'react'
import { PhoneIcon, TriangleAlertIcon } from 'lucide-react'

import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'
import { SEVERIDAD_LABELS, TIPO_ALERGIA_LABELS, etiquetaTipoSangre } from '../labels'
import type { AlergiaCritica, ContactoEmergencia, DatosCriticosResponse } from '../types'

function Bloque({
  titulo,
  destacado = false,
  children,
}: {
  titulo: string
  destacado?: boolean
  children: ReactNode
}) {
  return (
    <section
      aria-label={titulo}
      className={cn(
        'min-w-0 rounded-lg border p-4',
        destacado ? 'border-destructive bg-destructive/10' : 'border-border',
      )}
    >
      <h3
        className={cn(
          'mb-2 text-xs font-semibold tracking-wide uppercase',
          destacado ? 'text-destructive' : 'text-muted-foreground',
        )}
      >
        {titulo}
      </h3>
      {children}
    </section>
  )
}

function Vacio({ children }: { children: ReactNode }) {
  return <p className="text-sm text-muted-foreground">{children}</p>
}

function ItemAlergia({ alergia }: { alergia: AlergiaCritica }) {
  const grave = alergia.severidad === 'GRAVE'
  const detalle = [
    alergia.tipo ? TIPO_ALERGIA_LABELS[alergia.tipo] : null,
    alergia.medicamento ? `Medicamento: ${alergia.medicamento}` : null,
  ]
    .filter(Boolean)
    .join(' · ')
  return (
    <li className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
      <span className="font-semibold break-words">{alergia.nombre}</span>
      {alergia.severidad && (
        <Badge
          variant={grave ? 'destructive' : 'outline'}
          className={grave ? undefined : 'border-destructive text-destructive'}
        >
          {SEVERIDAD_LABELS[alergia.severidad]}
        </Badge>
      )}
      {detalle && <span className="w-full text-xs text-muted-foreground">{detalle}</span>}
    </li>
  )
}

function ItemContacto({ contacto }: { contacto: ContactoEmergencia }) {
  return (
    <li className="flex flex-wrap items-center gap-x-2 gap-y-1">
      <span className="font-semibold break-words">{contacto.nombre}</span>
      {contacto.esPrincipal && <Badge>Principal</Badge>}
      {contacto.parentesco && (
        <span className="text-sm text-muted-foreground">({contacto.parentesco})</span>
      )}
      <a
        href={`tel:${contacto.telefono.replace(/[^\d+]/g, '')}`}
        className="inline-flex w-full items-center gap-1 text-sm font-medium text-primary underline-offset-4 hover:underline"
        aria-label={`Llamar a ${contacto.nombre} al ${contacto.telefono}`}
      >
        <PhoneIcon className="size-3.5" aria-hidden="true" />
        {contacto.telefono}
      </a>
    </li>
  )
}

type DatosCriticosPanelProps = {
  datos: DatosCriticosResponse
  /** Qué hacer cuando no hay contactos de emergencia (cambia según quién mira el panel). */
  sugerenciaSinContactos?: string
  /**
   * Falló su última lectura, aunque todavía se esté reintentando. Lo que ya se sabía sigue a la vista, pero no se
   * afirma que el estudiante no tenga alergias, condiciones o contactos.
   */
  sinActualizar?: boolean
}

const SIN_COMPROBAR = 'No se pudo comprobar.'

/**
 * Datos críticos (RF-02, C1; glosario §12): tipo de sangre, alergias, condiciones preexistentes y
 * contactos de emergencia, en ese orden y en una sola tarjeta. Lo usan la historia clínica, la visita,
 * el carné QR y el portal del estudiante. Todos los contactos se muestran, con el principal primero.
 */
export function DatosCriticosPanel({
  datos,
  sugerenciaSinContactos = 'Agréguelos en Editar historia clínica.',
  sinActualizar = false,
}: DatosCriticosPanelProps) {
  const contactos = [...datos.contactosEmergencia].sort(
    (a, b) => Number(b.esPrincipal) - Number(a.esPrincipal),
  )
  const tieneAlergias = datos.alergias.length > 0

  return (
    <Card className="gap-4">
      <CardHeader>
        <CardTitle className="text-lg">Datos críticos</CardTitle>
        <CardDescription>
          {datos.nombreCompleto} · Matrícula {datos.matricula}
        </CardDescription>
      </CardHeader>
      <CardContent className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <Bloque titulo="Tipo de sangre">
          <p className="text-4xl leading-none font-bold">
            {datos.grupoSanguineoEtiqueta ?? etiquetaTipoSangre(datos.grupoSanguineo)}
          </p>
        </Bloque>

        <Bloque titulo="Alergias" destacado={tieneAlergias}>
          {tieneAlergias ? (
            <ul className="space-y-2">
              {datos.alergias.map((alergia, index) => (
                <ItemAlergia key={`${alergia.nombre}-${index}`} alergia={alergia} />
              ))}
            </ul>
          ) : (
            <Vacio>{sinActualizar ? SIN_COMPROBAR : 'Sin alergias registradas.'}</Vacio>
          )}
        </Bloque>

        <Bloque titulo="Condiciones preexistentes">
          {datos.condicionesPreexistentes.length > 0 ? (
            <div className="flex flex-wrap gap-1.5">
              {datos.condicionesPreexistentes.map((condicion, index) => (
                <Badge
                  key={`${condicion.nombre}-${index}`}
                  variant="outline"
                  className="max-w-full text-sm break-words whitespace-normal"
                >
                  {condicion.nombre}
                  {condicion.esCronica ? ' · crónica' : ''}
                </Badge>
              ))}
            </div>
          ) : (
            <Vacio>
              {sinActualizar ? SIN_COMPROBAR : 'Sin condiciones preexistentes registradas.'}
            </Vacio>
          )}
        </Bloque>

        <Bloque titulo="Contactos de emergencia">
          {contactos.length > 0 ? (
            <ul className="space-y-3">
              {contactos.map((contacto, index) => (
                <ItemContacto key={`${contacto.telefono}-${index}`} contacto={contacto} />
              ))}
            </ul>
          ) : sinActualizar ? (
            <Vacio>{SIN_COMPROBAR}</Vacio>
          ) : (
            <p className="flex items-start gap-1.5 text-sm font-medium text-foreground">
              <TriangleAlertIcon className="mt-0.5 size-4 shrink-0 text-warning" aria-hidden="true" />
              Sin contactos de emergencia. {sugerenciaSinContactos}
            </p>
          )}
        </Bloque>
      </CardContent>
    </Card>
  )
}

/** Esqueleto de carga con la misma disposición 2×2 del panel. */
export function DatosCriticosSkeleton() {
  return (
    <Card className="gap-4" aria-busy="true" aria-label="Cargando los datos críticos">
      <CardHeader>
        <Skeleton className="h-5 w-40" />
        <Skeleton className="h-4 w-64" />
      </CardHeader>
      <CardContent className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-28 w-full" />
        ))}
      </CardContent>
    </Card>
  )
}
