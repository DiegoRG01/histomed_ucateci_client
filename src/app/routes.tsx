import { Navigate, Routes, Route } from "react-router-dom";
import { ProtectedRoute } from "@/app/routes/ProtectedRoute";
import { RoleGuard } from "@/app/routes/RoleGuard";
import { HomeRedirect } from "@/app/routes/HomeRedirect";
import { AppLayout } from "@/app/layout/AppLayout";
import { LoginPage } from "@/features/auth/components/LoginPage";
import { TipoMedicamentoListPage } from "@/features/catalogos/components/TipoMedicamentoListPage";
import { UnidadMedidaListPage } from "@/features/catalogos/components/UnidadMedidaListPage";
import { UsuarioListPage } from "@/features/usuarios/components/UsuarioListPage";
import { ArticuloInventarioListPage } from "@/features/inventario/components/ArticuloInventarioListPage";
import { MovimientoInventarioListPage } from "@/features/inventario/components/MovimientoInventarioListPage";
import { PlaceholderPage } from "@/components/PlaceholderPage";
import { PaginaNoEncontrada } from "@/components/shared/PaginaNoEncontrada";
import { DashboardPage } from "@/features/dashboard/components/DashboardPage";
import { HistoriaClinicaPage } from "@/features/estudiantes/components/HistoriaClinicaPage";
import { CarnePage } from "@/features/estudiantes/components/CarnePage";
import { EstudianteFormPage } from "@/features/estudiantes/components/EstudianteFormPage";
import { EstudianteListPage } from "@/features/estudiantes/components/EstudianteListPage";

const PROXIMAMENTE = "Este módulo estará disponible próximamente.";

/**
 * Todas las rutas del layout llevan RoleGuard con un permiso de PERMISOS (§3). Una ruta
 * prohibida muestra AccesoDenegado en el sitio; una desconocida, PaginaNoEncontrada.
 */
export function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route
        element={
          <ProtectedRoute>
            <AppLayout />
          </ProtectedRoute>
        }
      >
        <Route path="/" element={<HomeRedirect />} />
        <Route
          path="/inicio"
          element={
            <RoleGuard permiso="inicio">
              <DashboardPage />
            </RoleGuard>
          }
        />
        <Route path="/dashboard" element={<Navigate to="/inicio" replace />} />
        <Route
          path="/mi-historia"
          element={
            <RoleGuard permiso="miHistoria">
              <PlaceholderPage
                title="Mi historia clínica"
                description="Su historia clínica estará disponible próximamente. Aquí podrá consultarla y actualizar sus contactos de emergencia."
              />
            </RoleGuard>
          }
        />
        <Route
          path="/estudiantes"
          element={
            <RoleGuard permiso="estudiantesBuscarVer">
              <EstudianteListPage />
            </RoleGuard>
          }
        />
        <Route
          path="/estudiantes/nuevo"
          element={
            <RoleGuard permiso="estudiantesRegistrar">
              <EstudianteFormPage />
            </RoleGuard>
          }
        />
        <Route
          path="/estudiantes/:id"
          element={
            <RoleGuard permiso="estudiantesBuscarVer">
              <HistoriaClinicaPage />
            </RoleGuard>
          }
        />
        <Route
          path="/estudiantes/:id/editar"
          element={
            <RoleGuard permiso="historiaEditar">
              <EstudianteFormPage />
            </RoleGuard>
          }
        />
        <Route
          path="/carne/:token"
          element={
            <RoleGuard permiso="carne">
              <CarnePage />
            </RoleGuard>
          }
        />
        <Route
          path="/visitas"
          element={
            <RoleGuard permiso="visitas">
              <PlaceholderPage title="Visitas" description={PROXIMAMENTE} />
            </RoleGuard>
          }
        />
        <Route
          path="/donaciones"
          element={
            <RoleGuard permiso="donaciones">
              <PlaceholderPage title="Campañas de donación" description={PROXIMAMENTE} />
            </RoleGuard>
          }
        />
        <Route
          path="/requisiciones"
          element={
            <RoleGuard permiso="requisiciones">
              <PlaceholderPage title="Requisiciones" description={PROXIMAMENTE} />
            </RoleGuard>
          }
        />
        <Route
          path="/reportes"
          element={
            <RoleGuard permiso="reportes">
              <PlaceholderPage title="Reportes" description={PROXIMAMENTE} />
            </RoleGuard>
          }
        />
        <Route
          path="/auditoria"
          element={
            <RoleGuard permiso="bitacora">
              <PlaceholderPage title="Bitácora de auditoría" description={PROXIMAMENTE} />
            </RoleGuard>
          }
        />
        <Route
          path="/catalogos/tipos-medicamento"
          element={
            <RoleGuard permiso="catalogosInventario">
              <TipoMedicamentoListPage />
            </RoleGuard>
          }
        />
        <Route
          path="/catalogos/unidades-medida"
          element={
            <RoleGuard permiso="catalogosInventario">
              <UnidadMedidaListPage />
            </RoleGuard>
          }
        />
        <Route
          path="/usuarios"
          element={
            <RoleGuard permiso="usuarios">
              <UsuarioListPage />
            </RoleGuard>
          }
        />
        <Route
          path="/inventario/articulos"
          element={
            <RoleGuard permiso="inventarioGestionar">
              <ArticuloInventarioListPage />
            </RoleGuard>
          }
        />
        <Route
          path="/inventario/medicamentos"
          element={<Navigate to="/inventario/articulos" replace />}
        />
        <Route
          path="/inventario/movimientos"
          element={
            <RoleGuard permiso="inventarioGestionar">
              <MovimientoInventarioListPage />
            </RoleGuard>
          }
        />
        <Route path="*" element={<PaginaNoEncontrada />} />
      </Route>
    </Routes>
  );
}
