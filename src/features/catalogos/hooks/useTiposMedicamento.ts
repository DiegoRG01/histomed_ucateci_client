import { createResourceApiFlatList } from '@/lib/api-factory'
import { createCrudHooks } from '@/lib/crud-hooks-factory'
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
)
