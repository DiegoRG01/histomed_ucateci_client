import { AlergiasSection } from './AlergiasSection'
import { CondicionesPreexistentesSection } from './CondicionesPreexistentesSection'
import { ContactosSection } from './ContactosSection'
import { MedicamentosHabitualesSection } from './MedicamentosHabitualesSection'
import { MedicoReferenciaSection } from './MedicoReferenciaSection'

type HistoriaClinicaTabProps = { estudianteId: number }

/**
 * Pestaña «Historia clínica» del formulario. Primero los datos críticos en el mismo orden del panel
 * (alergias, condiciones preexistentes y contactos de emergencia); después, el resto de la historia,
 * que se conserva por decisión del usuario.
 */
export function HistoriaClinicaTab({ estudianteId }: HistoriaClinicaTabProps) {
  return (
    <div className="space-y-6">
      <AlergiasSection estudianteId={estudianteId} />
      <CondicionesPreexistentesSection estudianteId={estudianteId} />
      <ContactosSection estudianteId={estudianteId} />
      <MedicamentosHabitualesSection estudianteId={estudianteId} />
      <MedicoReferenciaSection estudianteId={estudianteId} />
    </div>
  )
}
