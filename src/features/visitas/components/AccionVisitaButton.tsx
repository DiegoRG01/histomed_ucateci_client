import { Link } from 'react-router-dom'
import { ClipboardPlusIcon } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { useVisitaAbierta } from '../hooks/use-historial-estudiante'

/**
 * Paso siguiente desde la historia clínica (D5, D6): registrar una visita o continuar la que está abierta. Si no se
 * pudo comprobar y no se sabía de ninguna, ofrece registrar: esa pantalla vuelve a comprobarlo y avisa.
 */
export function AccionVisitaButton({ estudianteId }: { estudianteId: number }) {
  const { abierta, cargando } = useVisitaAbierta(estudianteId)

  if (cargando) {
    return (
      <Button disabled aria-busy="true">
        <ClipboardPlusIcon /> Registrar visita
      </Button>
    )
  }

  return (
    <Button asChild>
      <Link to={abierta ? `/visitas/${abierta.id}` : `/visitas/nueva?estudiante=${estudianteId}`}>
        <ClipboardPlusIcon /> {abierta ? 'Continuar visita' : 'Registrar visita'}
      </Link>
    </Button>
  )
}
