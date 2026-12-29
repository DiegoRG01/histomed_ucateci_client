import { useState } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { useAuth } from '@/features/auth/hooks/useAuth'
import { usePermiso } from '@/features/auth/hooks/usePermiso'
import { BuscadorEstudiante } from '@/features/estudiantes/components/BuscadorEstudiante'
import { formatFechaCompleta } from '@/lib/fechas'
import { AccesosRapidos } from './AccesosRapidos'
import { AlertasExistenciaMinimaCard } from './AlertasExistenciaMinimaCard'
import { ResumenReportesCard } from './ResumenReportesCard'

function Cabecera() {
  const { user } = useAuth()
  const [hoy] = useState(() => formatFechaCompleta(new Date()))
  const nombre = user?.nombreCompleto ?? user?.username

  return (
    <div className="rounded-xl bg-linear-to-r from-sidebar to-primary px-6 py-5 text-white shadow-sm">
      <h1 className="text-2xl font-bold">Inicio</h1>
      <p className="mt-1 text-sm break-words">
        {nombre ? `Le damos la bienvenida, ${nombre}. ` : ''}Hoy es {hoy}.
      </p>
    </div>
  )
}

/**
 * Inicio por rol (§3, D3, D-05). Cada widget se monta solo si algún rol de la cuenta puede llamar a su
 * endpoint, para no generar denegaciones en la bitácora. Con varios roles se ven los de todos:
 * - Enfermería: búsqueda rápida de estudiantes (camino a la historia clínica).
 * - Almacén: alertas de existencia mínima.
 * - Administración: visitas de este mes; por sí sola, sin datos clínicos ni de inventario.
 *
 * Todas las cuentas tienen además accesos a sus módulos.
 */
export function DashboardPage() {
  const verEstudiantes = usePermiso('estudiantesBuscarVer')
  const verAlertasExistencia = usePermiso('alertasExistenciaMinima')
  const verReportes = usePermiso('reportes')
  // Almacén solo tiene dos accesos, que caben junto a las alertas. Con más roles harían una columna larga y estrecha.
  const accesosAlLado = verAlertasExistencia && !verEstudiantes && !verReportes

  return (
    <div className="space-y-6">
      <Cabecera />

      {verEstudiantes && (
        <Card>
          <CardHeader>
            <CardTitle>Buscar estudiante</CardTitle>
            <CardDescription>
              Escriba el nombre o la matrícula y elija al estudiante para abrir su historia clínica.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <BuscadorEstudiante origen="inicio" autoFocus />
          </CardContent>
        </Card>
      )}

      {verReportes && <ResumenReportesCard />}

      {accesosAlLado ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <div className="lg:col-span-2">
            <AlertasExistenciaMinimaCard />
          </div>
          <AccesosRapidos />
        </div>
      ) : (
        <>
          {verAlertasExistencia && <AlertasExistenciaMinimaCard />}
          <AccesosRapidos />
        </>
      )}
    </div>
  )
}
