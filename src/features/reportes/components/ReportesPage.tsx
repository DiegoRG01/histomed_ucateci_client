import { useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { useSearchParams } from 'react-router-dom'

import { PageHeader } from '@/components/shared/PageHeader'
import { useMedicamentosMasAdministrados, useVisitasPorMes } from '../hooks/use-reportes'
import { etiquetaMes, leerPeriodo, MESES_DISPONIBLES, ultimosMeses, type Periodo } from '../periodo'
import { CLAVES_REPORTES } from '../query-keys'
import { MedicamentosMasAdministradosCard } from './MedicamentosMasAdministradosCard'
import { PeriodoForm } from './PeriodoForm'
import { VisitasPorMesCard } from './VisitasPorMesCard'

/**
 * Los dos reportes de la tesis (RF-09, A8), agregados: nada enlaza a un estudiante. El periodo generado va en la URL
 * (`?desde=AAAA-MM&hasta=AAAA-MM`), así que se conserva al recargar.
 */
export function ReportesPage() {
  const qc = useQueryClient()
  const [searchParams, setSearchParams] = useSearchParams()
  const [meses] = useState(() => ultimosMeses(MESES_DISPONIBLES, new Date()))
  const periodo = leerPeriodo(searchParams, meses)
  // Las mismas consultas que leen las tarjetas: aquí solo dicen si se está generando.
  const visitas = useVisitasPorMes(periodo)
  const medicamentos = useMedicamentosMasAdministrados(periodo)
  const generando = visitas.isFetching || medicamentos.isFetching

  function generar(nuevo: Periodo) {
    if (nuevo.desde !== periodo?.desde || nuevo.hasta !== periodo.hasta) {
      setSearchParams(nuevo)
    } else if (!generando) {
      void qc.invalidateQueries({ queryKey: CLAVES_REPORTES.todos })
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader title="Reportes mensuales" />
      <PeriodoForm
        meses={meses}
        inicial={periodo ?? { desde: meses[0], hasta: meses[0] }}
        generando={generando}
        onGenerar={generar}
      />
      {periodo ? (
        <>
          <h2 className="text-lg font-semibold">
            Periodo: {etiquetaMes(periodo.desde)}
            {periodo.hasta !== periodo.desde && ` a ${etiquetaMes(periodo.hasta)}`}
          </h2>
          <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-[2fr_3fr]">
            <VisitasPorMesCard periodo={periodo} />
            <MedicamentosMasAdministradosCard periodo={periodo} />
          </div>
        </>
      ) : (
        <p className="text-sm text-muted-foreground">Elija el periodo y pulse «Generar reporte».</p>
      )}
    </div>
  )
}
