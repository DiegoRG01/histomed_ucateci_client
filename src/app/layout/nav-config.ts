import type { LucideIcon } from 'lucide-react'
import {
  House,
  GraduationCap,
  Eye,
  FileHeart,
  Heart,
  Package,
  ClipboardList,
  BarChart3,
  Users,
  LayoutGrid,
  Shield,
  Timer,
} from 'lucide-react'
import type { Permiso } from '@/app/permissions'
import { cronometrajeActivo } from '@/lib/cronometraje'

/**
 * Menú por rol (D3). Cada entrada declara el permiso de PERMISOS que la habilita y NavMain filtra con puede(). Es una
 * sola lista: una cuenta con varios roles ve las entradas de todos, sin repetir.
 */
export type NavChildItem = {
  label: string
  path: string
  permiso: Permiso
}

export type NavItem = {
  label: string
  path?: string
  icon: LucideIcon
  /** Obligatorio en las hojas; un grupo es visible si alguno de sus hijos lo es. */
  permiso?: Permiso
  children?: NavChildItem[]
}

export type NavSection = {
  label: string
  items: NavItem[]
}

export const navSections: NavSection[] = [
  {
    label: 'Principal',
    items: [{ label: 'Inicio', path: '/inicio', icon: House, permiso: 'inicio' }],
  },
  {
    label: 'Clínico',
    items: [
      { label: 'Estudiantes', path: '/estudiantes', icon: GraduationCap, permiso: 'estudiantesBuscarVer' },
      { label: 'Visitas', path: '/visitas', icon: Eye, permiso: 'visitas' },
      { label: 'Campañas de donación', path: '/donaciones', icon: Heart, permiso: 'donaciones' },
      // Solo en la compilación de la evaluación (LINEAMIENTOS §7, punto 1).
      ...(cronometrajeActivo()
        ? [
            {
              label: 'Cronometraje',
              path: '/cronometraje',
              icon: Timer,
              permiso: 'cronometraje' as const,
            },
          ]
        : []),
    ],
  },
  {
    label: 'Inventario',
    items: [
      {
        label: 'Inventario',
        icon: Package,
        children: [
          { label: 'Artículos de inventario', path: '/inventario/articulos', permiso: 'inventarioGestionar' },
          { label: 'Entradas y salidas', path: '/inventario/movimientos', permiso: 'inventarioGestionar' },
          {
            label: 'Alertas de existencia mínima',
            path: '/inventario/alertas',
            permiso: 'alertasExistenciaMinima',
          },
        ],
      },
      {
        label: 'Catálogos',
        icon: LayoutGrid,
        children: [
          { label: 'Grupos terapéuticos', path: '/catalogos/tipos-medicamento', permiso: 'catalogosInventario' },
          { label: 'Unidades de medida', path: '/catalogos/unidades-medida', permiso: 'catalogosInventario' },
        ],
      },
      { label: 'Requisiciones', path: '/requisiciones', icon: ClipboardList, permiso: 'requisiciones' },
    ],
  },
  {
    label: 'Administración',
    items: [
      { label: 'Reportes', path: '/reportes', icon: BarChart3, permiso: 'reportes' },
      { label: 'Usuarios', path: '/usuarios', icon: Users, permiso: 'usuarios' },
      { label: 'Bitácora de auditoría', path: '/auditoria', icon: Shield, permiso: 'bitacora' },
    ],
  },
  // Al final: la cuenta que además es del personal empieza en «Inicio». Para la que solo es de estudiante es la única.
  {
    label: 'Mi historia',
    items: [{ label: 'Mi historia clínica', path: '/mi-historia', icon: FileHeart, permiso: 'miHistoria' }],
  },
]
