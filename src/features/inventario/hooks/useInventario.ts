import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { apiClient } from '@/lib/api-client'
import { releerAlGuardar } from '@/lib/resultado-incierto'
import { CLAVES_INVENTARIO } from '../query-keys'
import type {
  ArticuloInventario,
  ClasificacionMedicamentoRequest,
  CreateInsumoRequest,
  CreateMedicamentoRequest,
  ExistenciaArticulo,
  ExistenciaMinimaRequest,
  Medicamento,
} from '../types'

/*
 * Contratos reales del backend (CINV-01): GET /insumos y GET /medicamentos devuelven listas planas,
 * sin paginar. No hay PUT ni DELETE de /insumos/{id} ni de /medicamentos/{id}: de un artículo solo se
 * edita su existencia mínima (PUT /insumos/{id}/existencia-minima) y, si es un medicamento, su
 * clasificación (PUT /medicamentos/{id}/clasificacion). Las dos, solo almacén.
 */

/** Artículos de inventario con saldo y alerta (solo almacén). */
export function useArticulosInventario() {
  return useQuery({
    queryKey: CLAVES_INVENTARIO.listaArticulos,
    queryFn: () => apiClient.get<ArticuloInventario[]>('/insumos').then((r) => r.data),
  })
}

/** Saldo y existencia mínima de un artículo (solo almacén). */
export function useExistenciaArticulo(insumoId: number | null | undefined) {
  return useQuery({
    queryKey: CLAVES_INVENTARIO.existencia(insumoId ?? 0),
    queryFn: () =>
      apiClient.get<ExistenciaArticulo>(`/insumos/${insumoId}/stock`).then((r) => r.data),
    enabled: !!insumoId,
  })
}

/**
 * Catálogo de medicamentos (enfermería y almacén). Lo usan también los formularios de alergias y
 * medicamentos habituales del estudiante. Sin red falla y se dice; en pausa, «Clasificar» esperaría sin fin. Al
 * volver la red se lee solo: es un catálogo, no una lectura que quede en la bitácora.
 */
export function useMedicamentos() {
  return useQuery({
    queryKey: CLAVES_INVENTARIO.listaMedicamentos,
    queryFn: () => apiClient.get<Medicamento[]>('/medicamentos').then((r) => r.data),
    networkMode: 'always',
    refetchOnReconnect: true,
  })
}

export type NuevoArticulo =
  | { tipo: 'MEDICAMENTO'; datos: CreateMedicamentoRequest }
  | { tipo: 'INSUMO'; datos: CreateInsumoRequest }

/**
 * Crea un artículo: los medicamentos van por POST /medicamentos (que guarda sus datos propios) y los
 * materiales por POST /insumos. El backend rechaza un MEDICAMENTO en /insumos.
 */
export function useCrearArticulo() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (nuevo: NuevoArticulo): Promise<Medicamento | ArticuloInventario> =>
      nuevo.tipo === 'MEDICAMENTO'
        ? apiClient.post<Medicamento>('/medicamentos', nuevo.datos).then((r) => r.data)
        : apiClient.post<ArticuloInventario>('/insumos', nuevo.datos).then((r) => r.data),
    ...releerAlGuardar(() =>
      Promise.all([
        qc.invalidateQueries({ queryKey: CLAVES_INVENTARIO.articulos }),
        qc.invalidateQueries({ queryKey: CLAVES_INVENTARIO.medicamentos }),
        // Un artículo nuevo nace con saldo 0 y puede quedar en alerta (0 <= existencia mínima).
        qc.invalidateQueries({ queryKey: CLAVES_INVENTARIO.alertasExistenciaMinima }),
      ]),
    ),
  })
}

/** Cambia la existencia mínima de un artículo (medicamento o material). */
export function useActualizarExistenciaMinima() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, body }: { id: number; body: ExistenciaMinimaRequest }) =>
      apiClient
        .put<ArticuloInventario>(`/insumos/${id}/existencia-minima`, body)
        .then((r) => r.data),
    ...releerAlGuardar(() =>
      Promise.all([
        qc.invalidateQueries({ queryKey: CLAVES_INVENTARIO.articulos }),
        qc.invalidateQueries({ queryKey: CLAVES_INVENTARIO.medicamentos }),
        qc.invalidateQueries({ queryKey: CLAVES_INVENTARIO.alertasExistenciaMinima }),
      ]),
    ),
  })
}

/**
 * Cambia los principios activos de un medicamento y, si se envían, sus grupos terapéuticos (D-13). Sin red falla al
 * momento: en pausa se enviaría solo al volver la red y borraría lo que otra persona haya clasificado entretanto.
 */
export function useClasificarMedicamento() {
  const qc = useQueryClient()
  return useMutation({
    networkMode: 'always',
    mutationFn: ({ id, body }: { id: number; body: ClasificacionMedicamentoRequest }) =>
      apiClient.put<Medicamento>(`/medicamentos/${id}/clasificacion`, body).then((r) => r.data),
    ...releerAlGuardar(() => qc.invalidateQueries({ queryKey: CLAVES_INVENTARIO.medicamentos })),
  })
}
