import { useState } from 'react'
import { PillIcon } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Card, CardAction, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { ErrorCarga } from '@/components/shared/ErrorCarga'
import { usePermiso } from '@/features/auth/hooks/usePermiso'
import { textoListaVacia } from '@/lib/lista-vacia'
import { useAdministracionEnCurso, useAdministracionesDeVisita } from '../hooks/use-visitas'
import type { Visita } from '../types'
import { AdministracionesTable } from './AdministracionesTable'
import { AdministrarMedicamentoDialog } from './AdministrarMedicamentoDialog'

/** Medicamentos administrados en la visita y la acción de administrar (RF-04). Sin saldos: enfermería no los ve (§3). */
export function AdministracionesVisitaCard({ visita }: { visita: Visita }) {
  const { data, isPending, isError, error, refetch, isFetching } = useAdministracionesDeVisita(visita.id)
  const hayLeidas = (data?.content.length ?? 0) > 0
  const [administrando, setAdministrando] = useState(false)
  // Se salió de la visita mientras se guardaba y se volvió: la tabla todavía no lo muestra y se repetiría.
  const guardandoAnterior = useAdministracionEnCurso(visita.id) && !administrando
  const permitido = usePermiso('visitas')
  const puedeAdministrar =
    permitido && (visita.estadoVisita === 'EN_ATENCION' || visita.estadoVisita === 'ATENDIDO')

  return (
    <Card className="gap-4">
      <CardHeader>
        <CardTitle>Medicamentos administrados</CardTitle>
        {puedeAdministrar && (
          <CardAction>
            <Button variant="outline" disabled={guardandoAnterior} onClick={() => setAdministrando(true)}>
              <PillIcon /> Administrar medicamento
            </Button>
          </CardAction>
        )}
      </CardHeader>
      <CardContent className="space-y-4">
        {guardandoAnterior && (
          <p role="status" className="text-sm text-muted-foreground">
            Se está guardando una administración en esta visita. Espere a que termine antes de administrar otra.
          </p>
        )}
        {isError && (
          <ErrorCarga
            error={error}
            contexto={
              data
                ? 'No se pudieron actualizar los medicamentos administrados'
                : 'No se pudieron cargar los medicamentos administrados'
            }
            onReintentar={() => void refetch()}
            reintentando={isFetching}
          />
        )}
        {/* Si falla una actualización, lo ya administrado sigue a la vista: sin verlo se repetiría. Una lista vacía no: ya
            no se sabe si es cierta. */}
        {(!isError || hayLeidas) && (
          <AdministracionesTable
            administraciones={data?.content ?? []}
            isLoading={isPending}
            emptyMessage={textoListaVacia({ isFetching, isError }, 'No se administraron medicamentos en esta visita.')}
          />
        )}
      </CardContent>
      {/* No depende del estado de la visita: si cambia mientras se guarda, la respuesta todavía se muestra. */}
      {administrando && <AdministrarMedicamentoDialog visita={visita} onCerrar={() => setAdministrando(false)} />}
    </Card>
  )
}
