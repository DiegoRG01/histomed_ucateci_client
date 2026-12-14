import { Link } from 'react-router-dom'
import { ArrowRightIcon } from 'lucide-react'
import { PageHeader } from '@/components/shared/PageHeader'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { usePermiso } from '@/features/auth/hooks/usePermiso'
import { StudentQuickSearch } from './StudentQuickSearch'
import { TotalEstudiantesKpi } from './TotalEstudiantesKpi'
import { AlertasExistenciaMinimaCard } from './AlertasExistenciaMinimaCard'
import { GrupoSanguineoChart } from './GrupoSanguineoChart'
import { VisitasPorCarreraChart } from './VisitasPorCarreraChart'

type Acceso = { label: string; to: string }

function AccesosRapidos({ titulo, descripcion, accesos }: {
  titulo: string
  descripcion: string
  accesos: Acceso[]
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{titulo}</CardTitle>
        <CardDescription>{descripcion}</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-wrap gap-2">
        {accesos.map((acceso) => (
          <Button key={acceso.to} variant="outline" asChild>
            <Link to={acceso.to}>
              {acceso.label}
              <ArrowRightIcon className="size-4" />
            </Link>
          </Button>
        ))}
      </CardContent>
    </Card>
  )
}

/**
 * Inicio por rol (§3, D3, D-05). Cada widget se monta solo si el rol puede llamar a su
 * endpoint, para no generar denegaciones en la bitácora:
 * - Enfermería: búsqueda rápida de estudiantes (camino a la historia clínica) y total.
 * - Almacén: alertas de existencia mínima y accesos al inventario.
 * - Administración: reportes agregados y acceso a la gestión de usuarios; sin datos
 *   clínicos ni de inventario.
 */
export function DashboardPage() {
  const verEstudiantes = usePermiso('estudiantesBuscarVer')
  const verAlertasExistencia = usePermiso('alertasExistenciaMinima')
  const gestionarInventario = usePermiso('inventarioGestionar')
  const verReportes = usePermiso('reportes')
  const gestionarUsuarios = usePermiso('usuarios')

  return (
    <div className="space-y-6">
      <PageHeader title="Inicio" />

      {verEstudiantes && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle>Buscar estudiante</CardTitle>
              <CardDescription>
                Escriba el nombre o la matrícula y elija al estudiante para abrir su historia clínica.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <StudentQuickSearch />
            </CardContent>
          </Card>
          <TotalEstudiantesKpi />
        </div>
      )}

      {(verAlertasExistencia || gestionarInventario) && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          {verAlertasExistencia && (
            <div className="lg:col-span-2">
              <AlertasExistenciaMinimaCard />
            </div>
          )}
          {gestionarInventario && (
            <AccesosRapidos
              titulo="Inventario"
              descripcion="Registre entradas y salidas y revise los artículos."
              accesos={[
                { label: 'Artículos de inventario', to: '/inventario/articulos' },
                { label: 'Entradas y salidas', to: '/inventario/movimientos' },
              ]}
            />
          )}
        </div>
      )}

      {verReportes && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <GrupoSanguineoChart />
          <VisitasPorCarreraChart />
        </div>
      )}

      {gestionarUsuarios && (
        <AccesosRapidos
          titulo="Usuarios"
          descripcion="Cree las cuentas del personal y asigne a cada una su rol."
          accesos={[{ label: 'Gestionar usuarios', to: '/usuarios' }]}
        />
      )}
    </div>
  )
}
