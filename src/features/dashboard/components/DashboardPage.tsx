import { Link } from 'react-router-dom'
import { ArrowRightIcon } from 'lucide-react'
import { PageHeader } from '@/components/shared/PageHeader'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { usePermiso } from '@/features/auth/hooks/usePermiso'
import { BuscadorEstudiante } from '@/features/estudiantes/components/BuscadorEstudiante'
import { AlertasExistenciaMinimaCard } from './AlertasExistenciaMinimaCard'
import { ResumenReportesCard } from './ResumenReportesCard'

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
 * - Enfermería: búsqueda rápida de estudiantes (camino a la historia clínica).
 * - Almacén: alertas de existencia mínima y accesos al inventario.
 * - Administración: visitas de este mes y accesos a los reportes, la bitácora y los usuarios;
 *   sin datos clínicos ni de inventario.
 */
export function DashboardPage() {
  const verEstudiantes = usePermiso('estudiantesBuscarVer')
  const verAlertasExistencia = usePermiso('alertasExistenciaMinima')
  const gestionarInventario = usePermiso('inventarioGestionar')
  const verReportes = usePermiso('reportes')
  const verBitacora = usePermiso('bitacora')
  const gestionarUsuarios = usePermiso('usuarios')
  const accesosAdministracion: Acceso[] = [
    ...(verReportes ? [{ label: 'Reportes mensuales', to: '/reportes' }] : []),
    ...(verBitacora ? [{ label: 'Bitácora de auditoría', to: '/auditoria' }] : []),
    ...(gestionarUsuarios ? [{ label: 'Gestionar usuarios', to: '/usuarios' }] : []),
  ]

  return (
    <div className="space-y-6">
      <PageHeader title="Inicio" />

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

      {verReportes && <ResumenReportesCard />}

      {accesosAdministracion.length > 0 && (
        <AccesosRapidos
          titulo="Administración"
          descripcion="Consulte los reportes y la bitácora, y gestione las cuentas."
          accesos={accesosAdministracion}
        />
      )}
    </div>
  )
}
