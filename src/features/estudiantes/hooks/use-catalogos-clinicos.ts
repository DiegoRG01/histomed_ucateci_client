import { useQuery } from '@tanstack/react-query'
import {
  listAlergiasCatalogo,
  listCondicionesPreexistentesCatalogo,
} from '../api/catalogos-clinicos-api'
import { CLAVES_ESTUDIANTE } from '../query-keys'

export function useAlergiasCatalogo() {
  return useQuery({
    queryKey: CLAVES_ESTUDIANTE.catalogoAlergias,
    queryFn: listAlergiasCatalogo,
  })
}

export function useCondicionesPreexistentesCatalogo() {
  return useQuery({
    queryKey: CLAVES_ESTUDIANTE.catalogoCondicionesPreexistentes,
    queryFn: listCondicionesPreexistentesCatalogo,
  })
}
