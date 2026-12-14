import { apiClient, RUTAS_AUTH } from "@/lib/api-client";
import type { LoginRequest, LoginResponse, PerfilResponse } from "../types";

export async function login(credentials: LoginRequest): Promise<LoginResponse> {
  const { data } = await apiClient.post<LoginResponse>(
    RUTAS_AUTH.login,
    credentials,
  );

  return data;
}

/**
 * Renueva el token (SEC-07). Solo se llama ante actividad del usuario (useInactivityLogout), nunca
 * desde consultas automáticas: si no, el cierre por inactividad dejaría de funcionar.
 */
export async function renovarToken(): Promise<LoginResponse> {
  const { data } = await apiClient.post<LoginResponse>(RUTAS_AUTH.renovar);
  return data;
}

/**
 * Revoca en el servidor todos los tokens del usuario (SEC-07). Recibe el token explícitamente porque
 * el cliente lo borra en el mismo instante. Es de mejor esfuerzo: un fallo no impide el cierre local.
 */
export async function cerrarSesionEnServidor(token: string): Promise<void> {
  await apiClient.post(RUTAS_AUTH.logout, null, {
    headers: { Authorization: `Bearer ${token}` },
    timeout: 5000,
  });
}

export async function obtenerPerfil(): Promise<PerfilResponse> {
  const { data } = await apiClient.get<PerfilResponse>(RUTAS_AUTH.me);
  return data;
}
