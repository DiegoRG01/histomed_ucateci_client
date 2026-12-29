import { toast } from 'sonner'

import { FormDialog } from '@/components/shared/FormDialog'
import type { AdministracionFormValues } from '../administracion-schemas'
import { TEXTOS_ALERTA } from '../alerta-clinica'
import { useEnvioConAlertas } from '../hooks/use-envio-con-alertas'
import { useAdministrarMedicamento } from '../hooks/use-visitas'
import type { AdministracionMedicamento, Visita } from '../types'
import { AdministracionForm } from './AdministracionForm'
import { AlertaClinicaDialog } from './AlertaClinicaDialog'

type AdministrarMedicamentoDialogProps = {
  visita: Visita
  onCerrar: () => void
}

/**
 * Administrar un medicamento en la visita (RF-04, RF-06). El envío vive aquí, por encima del formulario, y nada lo
 * cierra mientras se espera la respuesta: una alerta que llega tarde siempre tiene dónde mostrarse. Móntelo al abrirlo.
 */
export function AdministrarMedicamentoDialog({ visita, onCerrar }: AdministrarMedicamentoDialogProps) {
  const administrar = useAdministrarMedicamento(visita)
  const envio = useEnvioConAlertas<AdministracionFormValues, AdministracionMedicamento>({
    momento: 'ADMINISTRACION',
    enviar: administrar.mutateAsync,
    onExito: (_, sigueAqui) => {
      toast.success('Medicamento administrado', {
        // Puede haber otra visita en pantalla: no debe parecer que se administró en esa.
        description: sigueAqui
          ? 'Quedó registrado en la visita y en la historia clínica del estudiante.'
          : TEXTOS_ALERTA.ADMINISTRACION.fuera.exito,
      })
      onCerrar()
    },
  })

  return (
    <>
      <FormDialog
        open
        onOpenChange={(abierto) => {
          if (!abierto && !envio.enviando && !envio.pendiente) onCerrar()
        }}
        title="Administrar medicamento"
        description={`${visita.estudianteNombreCompleto} (${visita.estudianteMatricula})`}
      >
        <AdministracionForm
          onSubmit={envio.intentar}
          onCancel={onCerrar}
          guardando={envio.enviando}
          aviso={envio.aviso}
        />
      </FormDialog>
      {envio.pendiente && (
        <AlertaClinicaDialog
          momento="ADMINISTRACION"
          estudiante={{ nombreCompleto: visita.estudianteNombreCompleto, matricula: visita.estudianteMatricula }}
          alertas={envio.pendiente.alertas}
          nuevas={envio.pendiente.nuevas}
          enviando={envio.enviando}
          error={envio.error}
          errorMotivo={envio.errorMotivo}
          onConfirmar={envio.confirmar}
          onRechazar={envio.rechazar}
        />
      )}
    </>
  )
}
