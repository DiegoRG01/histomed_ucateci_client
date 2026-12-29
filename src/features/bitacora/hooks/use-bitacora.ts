import { useMutation, useQuery } from '@tanstack/react-query'
import { toast } from 'sonner'
import { usePermiso } from '@/features/auth/hooks/usePermiso'
import { recordarCuenta } from '@/lib/auth-token'
import { descargarArchivo } from '@/lib/descargar'
import { getErrorMessage } from '@/lib/form-errors'
import { buscarEnBitacora, exportarBitacora } from '../api/bitacora-api'
import { sonIguales, type FiltrosBitacora } from '../filtros'
import { CLAVES_BITACORA } from '../query-keys'

/** Una página de la bitácora, de la más reciente a la más antigua. Solo administración (§3). */
export function useBitacora(filtros: FiltrosBitacora, pagina: number) {
  return useQuery({
    queryKey: CLAVES_BITACORA.pagina(filtros, pagina),
    queryFn: () => buscarEnBitacora(filtros, pagina),
    enabled: usePermiso('bitacora'),
    staleTime: 0,
    // Al pasar de página sigue a la vista la anterior. Con otros filtros no: sus filas y su cuenta parecerían las nuevas.
    // Tampoco una página vacía (la que ya no existe): se leería que no hay registros.
    placeholderData: (anterior, consulta) =>
      consulta && sonIguales(consulta.queryKey[1], filtros) && anterior?.content.length ? anterior : undefined,
  })
}

/**
 * Descarga la bitácora en CSV con los filtros que recibe. El resultado se dice aunque se salga de la página, pero no si
 * la sesión ya no es de quien la pidió.
 */
export function useExportarBitacora() {
  return useMutation({
    mutationFn: exportarBitacora,
    onMutate: recordarCuenta,
    onSuccess: ({ contenido, nombre }, _filtros, mismaCuenta) => {
      if (mismaCuenta()) descargarArchivo(contenido, nombre)
    },
    onError: (error, _filtros, mismaCuenta) => {
      if (mismaCuenta?.()) toast.error(getErrorMessage(error, 'No se pudo exportar la bitácora'))
    },
  })
}
