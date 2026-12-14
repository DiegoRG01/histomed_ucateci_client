import { useMutation, useQuery, useQueryClient, type QueryClient, type QueryKey } from '@tanstack/react-query'

type CrudHooksOptions = {
  /**
   * Claves adicionales que se invalidan tras crear, editar o eliminar. Sirve para que una
   * sección de la historia clínica marque como obsoletos los datos críticos y la aptitud para
   * donar del mismo estudiante sin volver a pedir todo lo demás.
   */
  invalidarTambien?: readonly QueryKey[]
}

/**
 * Hooks CRUD de React Query para un recurso. `queryKey` puede ser una cadena (clave de un solo
 * elemento, como antes) o un arreglo, p. ej. `['estudiantes', 5, 'alergias']`, para colgar el
 * recurso de la clave de su estudiante.
 */
export function createCrudHooks<TDto, TCreate, TUpdate, TList = unknown>(
  queryKey: string | QueryKey,
  api: {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    list: (...args: any[]) => Promise<TList>
    getById: (id: number | string) => Promise<TDto>
    create: (body: TCreate) => Promise<TDto>
    update: (id: number | string, body: TUpdate) => Promise<TDto>
    remove: (id: number | string) => Promise<void>
  },
  options: CrudHooksOptions = {},
) {
  const base: QueryKey = typeof queryKey === 'string' ? [queryKey] : queryKey
  const claves: readonly QueryKey[] = [base, ...(options.invalidarTambien ?? [])]

  function invalidar(queryClient: QueryClient) {
    return Promise.all(claves.map((clave) => queryClient.invalidateQueries({ queryKey: clave })))
  }

  return {
    useList: (...args: unknown[]) =>
      useQuery({ queryKey: [...base, 'list', args], queryFn: () => api.list(...args) }),

    useGetById: (id: number | string | undefined) =>
      useQuery({
        queryKey: [...base, id],
        queryFn: () => api.getById(id as number | string),
        enabled: id !== undefined,
      }),

    useCreate: () => {
      const queryClient = useQueryClient()
      return useMutation({
        mutationFn: api.create,
        onSuccess: () => invalidar(queryClient),
      })
    },

    useUpdate: () => {
      const queryClient = useQueryClient()
      return useMutation({
        mutationFn: ({ id, body }: { id: number | string; body: TUpdate }) => api.update(id, body),
        onSuccess: () => invalidar(queryClient),
      })
    },

    useRemove: () => {
      const queryClient = useQueryClient()
      return useMutation({
        mutationFn: (id: number | string) => api.remove(id),
        onSuccess: () => invalidar(queryClient),
      })
    },
  }
}
