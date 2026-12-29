import { Link } from 'react-router-dom'
import {
  ArrowLeftRightIcon,
  ArrowRightIcon,
  BarChart3Icon,
  ClipboardPlusIcon,
  EyeIcon,
  GraduationCapIcon,
  PackageIcon,
  ShieldIcon,
  UsersIcon,
  type LucideIcon,
} from 'lucide-react'
import { puede, type Permiso } from '@/app/permissions'
import { useAuth } from '@/features/auth/hooks/useAuth'

type Acceso = { titulo: string; descripcion: string; to: string; icono: LucideIcon; permiso: Permiso }

/** Solo enlaces: no leen nada, así que abrir «Inicio» no añade registros a la bitácora. */
const ACCESOS: Acceso[] = [
  {
    titulo: 'Registrar visita',
    descripcion: 'Busque al estudiante, revise sus datos críticos y anote el motivo.',
    to: '/visitas/nueva',
    icono: ClipboardPlusIcon,
    permiso: 'visitas',
  },
  {
    titulo: 'Visitas',
    descripcion: 'Vea quién está en atención y quién espera.',
    to: '/visitas',
    icono: EyeIcon,
    permiso: 'visitas',
  },
  {
    titulo: 'Estudiantes',
    descripcion: 'Consulte la lista o registre a un estudiante.',
    to: '/estudiantes',
    icono: GraduationCapIcon,
    permiso: 'estudiantesBuscarVer',
  },
  {
    titulo: 'Artículos de inventario',
    descripcion: 'Revise los saldos y las existencias mínimas.',
    to: '/inventario/articulos',
    icono: PackageIcon,
    permiso: 'inventarioGestionar',
  },
  {
    titulo: 'Entradas y salidas',
    descripcion: 'Registre lo que entra y lo que sale.',
    to: '/inventario/movimientos',
    icono: ArrowLeftRightIcon,
    permiso: 'inventarioGestionar',
  },
  {
    titulo: 'Reportes mensuales',
    descripcion: 'Visitas por mes y medicamentos más administrados.',
    to: '/reportes',
    icono: BarChart3Icon,
    permiso: 'reportes',
  },
  {
    titulo: 'Bitácora de auditoría',
    descripcion: 'Consulte quién abrió o cambió cada historia clínica y los accesos denegados.',
    to: '/auditoria',
    icono: ShieldIcon,
    permiso: 'bitacora',
  },
  {
    titulo: 'Gestionar usuarios',
    descripcion: 'Cree cuentas, cambie roles y desactive accesos.',
    to: '/usuarios',
    icono: UsersIcon,
    permiso: 'usuarios',
  },
]

/**
 * Accesos del «Inicio» a los módulos de los roles de la cuenta (§3, D3). Requisiciones, campañas y «Mi historia clínica»
 * no van aquí: están en el menú.
 */
export function AccesosRapidos() {
  const { user } = useAuth()
  const accesos = ACCESOS.filter((acceso) => puede(user?.roles, acceso.permiso))
  if (accesos.length === 0) return null

  return (
    <section aria-labelledby="accesos-rapidos" className="space-y-3">
      <h2 id="accesos-rapidos" className="font-semibold">
        Accesos rápidos
      </h2>
      {/* Las columnas dependen del ancho disponible, no del de la ventana: con el texto ampliado, caben menos. */}
      <ul className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,17rem),1fr))] gap-4">
        {accesos.map(({ titulo, descripcion, to, icono: Icono }) => (
          <li key={to}>
            <Link
              to={to}
              className="group flex h-full items-center gap-4 rounded-xl border bg-card p-4 shadow-sm transition-colors outline-none hover:border-primary focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
            >
              <span
                aria-hidden="true"
                className="flex size-11 shrink-0 items-center justify-center rounded-lg bg-accent text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground"
              >
                <Icono className="size-5" />
              </span>
              <span className="min-w-0 flex-1 wrap-anywhere">
                <span className="block font-medium">{titulo}</span>
                <span className="block text-sm text-muted-foreground">{descripcion}</span>
              </span>
              <ArrowRightIcon
                aria-hidden="true"
                className="size-4 shrink-0 text-muted-foreground transition-colors group-hover:text-primary"
              />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}
