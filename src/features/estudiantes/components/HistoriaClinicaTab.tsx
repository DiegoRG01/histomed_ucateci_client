import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { etiquetaTipoSangre } from '../labels'
import { AlergiasSection } from './AlergiasSection'
import { CondicionesPreexistentesSection } from './CondicionesPreexistentesSection'
import { ContactosSection } from './ContactosSection'
import { MedicamentosHabitualesSection } from './MedicamentosHabitualesSection'
import { MedicoReferenciaSection } from './MedicoReferenciaSection'

type HistoriaClinicaTabProps = {
  estudianteId: number
  grupoSanguineo: string
  /** Abre la pestaña «Identificación», el único sitio donde se edita el tipo de sangre. */
  onIrAIdentificacion: () => void
}

/**
 * Pestaña «Historia clínica» del formulario. Primero los datos críticos en el mismo orden del panel
 * (tipo de sangre, alergias, condiciones preexistentes y contactos de emergencia); después, el resto
 * de la historia, que se conserva por decisión del usuario. El tipo de sangre aquí solo se ve.
 */
export function HistoriaClinicaTab({
  estudianteId,
  grupoSanguineo,
  onIrAIdentificacion,
}: HistoriaClinicaTabProps) {
  return (
    <div className="space-y-6">
      <Card role="region" aria-label="Tipo de sangre">
        <CardHeader>
          <CardTitle>Tipo de sangre</CardTitle>
          <CardDescription>Se registra en la pestaña «Identificación».</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap items-center gap-4">
          <p className="text-2xl font-bold">{etiquetaTipoSangre(grupoSanguineo)}</p>
          <Button type="button" variant="outline" size="sm" onClick={onIrAIdentificacion}>
            Cambiar en Identificación
          </Button>
        </CardContent>
      </Card>
      <AlergiasSection estudianteId={estudianteId} />
      <CondicionesPreexistentesSection estudianteId={estudianteId} />
      <ContactosSection estudianteId={estudianteId} />
      <MedicamentosHabitualesSection estudianteId={estudianteId} />
      <MedicoReferenciaSection estudianteId={estudianteId} />
    </div>
  )
}
