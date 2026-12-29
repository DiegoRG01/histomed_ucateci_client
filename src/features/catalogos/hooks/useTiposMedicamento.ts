import { createResourceApiFlatList } from '@/lib/api-factory'
import { createCrudHooks } from '@/lib/crud-hooks-factory'
import { CLAVES_INVENTARIO } from '@/features/inventario/query-keys'
import type { TipoMedicamento, CreateTipoMedicamentoRequest } from '../types'

// GET /tipos-medicamento devuelve una lista plana, sin paginar (CINV-01).
const tiposMedicamentoApi = createResourceApiFlatList<TipoMedicamento, CreateTipoMedicamentoRequest>(
  '/tipos-medicamento',
)

export const {
  useList: useTiposMedicamento,
  useGetById: useTipoMedicamento,
  useCreate: useCreateTipoMedicamento,
  useUpdate: useUpdateTipoMedicamento,
  useRemove: useRemoveTipoMedicamento,
} = createCrudHooks<TipoMedicamento, CreateTipoMedicamentoRequest, CreateTipoMedicamentoRequest, TipoMedicamento[]>(
  'tipos-medicamento',
  tiposMedicamentoApi,
  // Los dos catálogos traen los grupos por nombre. Con el nombre anterior, un grupo recién renombrado
  // saldría sin marcar al clasificar y se perdería al guardar.
  { invalidarTambien: [CLAVES_INVENTARIO.medicamentos, CLAVES_INVENTARIO.listaPrincipiosActivos] },
)
