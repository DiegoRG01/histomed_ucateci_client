import type { LucideIcon } from 'lucide-react'
import {
  House,
  GraduationCap,
  Eye,
  Heart,
  Package,
  ClipboardList,
  BarChart3,
  Users,
  LayoutGrid,
  Shield,
} from 'lucide-react'
import type { Permiso } from '@/app/permissions'

/**
 * Menú por rol (D3). Cada entrada declara el permiso de PERMISOS que la habilita; NavMain
 * filtra con puede(). `proximamente` marca los módulos que hoy solo son un marcador de
 * posición: se muestran únicamente al rol dueño del módulo, con la etiqueta «Próximamente».
 * La página de aterrizaje del estudiante (/mi-historia) no tiene entrada en el menú.
 */
export type NavChildItem = {
  label: string
  path: string
  permiso: Permiso
  proximamente?: boolean
}

export type NavItem = {
  label: string
  path?: string
  icon: LucideIcon
  /** Obligatorio en las hojas; un grupo es visible si alguno de sus hijos lo es. */
  permiso?: Permiso
  proximamente?: boolean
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
      { label: 'Visitas', path: '/visitas', icon: Eye, permiso: 'visitas', proximamente: true },
      {
        label: 'Campañas de donación',
        path: '/donaciones',
        icon: Heart,
        permiso: 'donaciones',
        proximamente: true,
      },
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
        ],
      },
      {
        label: 'Catálogos',
        icon: LayoutGrid,
        children: [
          { label: 'Tipos de medicamento', path: '/catalogos/tipos-medicamento', permiso: 'catalogosInventario' },
          { label: 'Unidades de medida', path: '/catalogos/unidades-medida', permiso: 'catalogosInventario' },
        ],
      },
      {
        label: 'Requisiciones',
        path: '/requisiciones',
        icon: ClipboardList,
        permiso: 'requisiciones',
        proximamente: true,
      },
    ],
  },
  {
    label: 'Administración',
    items: [
      { label: 'Reportes', path: '/reportes', icon: BarChart3, permiso: 'reportes', proximamente: true },
      { label: 'Usuarios', path: '/usuarios', icon: Users, permiso: 'usuarios' },
      {
        label: 'Bitácora de auditoría',
        path: '/auditoria',
        icon: Shield,
        permiso: 'bitacora',
        proximamente: true,
      },
    ],
  },
]
