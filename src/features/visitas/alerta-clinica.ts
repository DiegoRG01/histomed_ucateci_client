import { isApiError, type ApiError } from '@/lib/api-client'
import type { AlertaClinica } from '@/types/alerta-clinica'

/** 'REGISTRO_VISITA': un clic, sin motivo. 'ADMINISTRACION': con motivo (D-03). */
export type MomentoAlerta = 'REGISTRO_VISITA' | 'ADMINISTRACION'

export type ErrorConAlertas = ApiError & { alertas: AlertaClinica[] }

/** Decide por el código, nunca por el texto. Sin lista no hay nada que mostrar ni, por tanto, que confirmar. */
export function esAlertaClinica(error: unknown): error is ErrorConAlertas {
  return (
    isApiError(error) && error.status === 409 && error.codigo === 'ALERTA_CLINICA' && (error.alertas?.length ?? 0) > 0
  )
}

export function esMotivoRequerido(error: unknown): boolean {
  return isApiError(error) && error.status === 400 && error.codigo === 'MOTIVO_REQUERIDO'
}

export const TIPO_ALERTA_LABELS: Record<AlertaClinica['tipo'], string> = {
  ALERGIA: 'Alergia',
  CONDICION_PREEXISTENTE: 'Condición preexistente',
  SIN_CLASIFICAR: 'Medicamento sin clasificar',
}

type TextosAlerta = {
  introduccion: string
  rechazar: string
  confirmar: string
  rechazado: string
  incierto: string
  /**
   * Avisos emergentes si se salió de la página antes de la respuesta. Puede haber otro estudiante en pantalla, o la
   * misma visita si se volvió a ella: dicen de dónde son, con palabras ciertas en los dos casos, y no nombran al
   * estudiante, su antecedente ni el medicamento.
   */
  fuera: { exito: string; sinGuardar: string; alerta: string; rechazo: string; fallo: string; incierto: string }
}

export const TEXTOS_ALERTA: Record<MomentoAlerta, TextosAlerta> = {
  REGISTRO_VISITA: {
    introduccion:
      'La visita todavía no se ha registrado. Revise lo que está contraindicado para este estudiante; al administrar un medicamento se comprobará de nuevo.',
    rechazar: 'No registrar la visita',
    confirmar: 'Revisé la alerta, registrar la visita',
    rechazado:
      'No se registró la visita porque hay una alerta clínica sin confirmar. El motivo que escribió sigue en el formulario.',
    incierto: 'Antes de repetir, compruebe si aparece una visita abierta de este estudiante.',
    fuera: {
      exito: 'Es la del formulario del que salió mientras se guardaba.',
      sinGuardar: 'No se registró la visita',
      alerta:
        'Hay una alerta clínica que no llegó a ver porque salió del formulario. Registre la visita de nuevo para revisarla.',
      rechazo:
        'Es la del formulario del que salió mientras se guardaba. Regístrela de nuevo para ver por qué se rechazó.',
      fallo: 'No se pudo registrar la visita',
      incierto:
        'Es la visita del formulario del que salió mientras se guardaba. Antes de repetir, compruebe en la historia clínica de ese estudiante si aparece una visita abierta.',
    },
  },
  ADMINISTRACION: {
    introduccion: 'Todavía no se ha administrado nada. Revise la alerta antes de decidir.',
    rechazar: 'No administrar',
    confirmar: 'Administrar de todos modos',
    rechazado:
      'No se administró el medicamento porque hay una alerta clínica sin confirmar. Cambie los datos, elija otro medicamento o cierre el formulario.',
    incierto:
      'Antes de repetir, cierre este formulario y compruebe si el medicamento aparece en «Medicamentos administrados».',
    fuera: {
      exito: 'Quedó registrado en la visita de la que salió mientras se guardaba.',
      sinGuardar: 'No se administró el medicamento',
      alerta:
        'Hay una alerta clínica que no llegó a ver porque salió de la visita. Vuelva a esa visita y repita el registro para revisarla.',
      rechazo:
        'Fue en la visita de la que salió mientras se guardaba. Vuelva a esa visita y repita el registro para ver por qué se rechazó.',
      fallo: 'No se pudo registrar la administración',
      incierto:
        'Fue en la visita de la que salió mientras se guardaba. Antes de repetir, abra esa visita y compruebe si el medicamento aparece en «Medicamentos administrados».',
    },
  },
}
