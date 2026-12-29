import { useLayoutEffect, useRef } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from '@/components/ui/sidebar'
import { AppSidebar } from './AppSidebar'
import { InactivityWarningDialog } from '@/features/auth/components/InactivityWarningDialog'
import { usePermiso } from '@/features/auth/hooks/usePermiso'
import { IndicadorCronometraje } from '@/features/cronometraje/components/IndicadorCronometraje'
import { BuscadorEstudiante } from '@/features/estudiantes/components/BuscadorEstudiante'
import { cronometrajeActivo } from '@/lib/cronometraje'
import { cn } from '@/lib/utils'

/** Estas páginas ya tienen su propio buscador: dos campos iguales confunden. */
const RUTAS_CON_BUSCADOR = ['/inicio', '/estudiantes', '/visitas/nueva']

/**
 * Marco de las páginas con sesión. Las cuentas con el rol de enfermería tienen en la cabecera el buscador de estudiantes,
 * para llegar a los datos críticos desde cualquier pantalla (RF-02); las demás solo ven la cabecera en el móvil.
 */
export function AppLayout() {
  const { pathname } = useLocation()
  const conBuscador = usePermiso('estudiantesBuscarVer') && !RUTAS_CON_BUSCADOR.includes(pathname)
  const contenido = useRef<HTMLDivElement>(null)

  // La barra de desplazamiento es la misma en todas las páginas: sin esto, una visita recién registrada se abriría por
  // la mitad, con los datos críticos fuera de la vista.
  useLayoutEffect(() => {
    if (contenido.current) contenido.current.scrollTop = 0
  }, [pathname])

  return (
    <SidebarProvider>
      <AppSidebar />
      <SidebarInset className="h-svh min-w-0">
        <header
          className={cn(
            'flex h-14 shrink-0 items-center gap-3 border-b px-4',
            !conBuscador && 'md:hidden',
          )}
        >
          <SidebarTrigger className="md:hidden" />
          <span className="text-lg font-bold text-primary md:hidden">HistoMed</span>
          {conBuscador && (
            <BuscadorEstudiante origen="cabecera" className="min-w-0 flex-1 md:max-w-sm" />
          )}
        </header>
        {/* «relative»: sin él, los textos solo para lector de pantalla añaden una segunda barra a la ventana. */}
        <div ref={contenido} className="relative flex-1 overflow-auto bg-page p-6">
          <Outlet />
        </div>
        {cronometrajeActivo() && <IndicadorCronometraje />}
      </SidebarInset>
      <InactivityWarningDialog />
    </SidebarProvider>
  )
}
