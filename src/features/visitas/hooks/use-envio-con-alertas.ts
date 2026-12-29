import { useRef, useState } from 'react'
import { toast } from 'sonner'

import { useEnPantalla } from '@/hooks/use-en-pantalla'
import { isApiError } from '@/lib/api-client'
import { getErrorMessage } from '@/lib/form-errors'
import type { AlertaClinica } from '@/types/alerta-clinica'
import { TEXTOS_ALERTA, esAlertaClinica, esMotivoRequerido, type MomentoAlerta } from '../alerta-clinica'
import { esResultadoIncierto } from '../resultado-incierto'

/** Un aviso emergente con dos frases no se alcanza a leer en el tiempo normal. */
const DURACION_AVISO = 15_000

export type Confirmacion = { alertasConfirmadas?: string[]; motivoConfirmacion?: string }

type AlertaPendiente<B> = {
  cuerpo: B
  alertas: AlertaClinica[]
  /** Claves que no estaban en el aviso anterior. */
  nuevas: string[]
}

type Opciones<B, R> = {
  momento: MomentoAlerta
  enviar: (cuerpo: B & Confirmacion) => Promise<R>
  /** `sigueAqui` es false si se salió de la página antes de la respuesta. */
  onExito: (respuesta: R, sigueAqui: boolean) => void
}

/**
 * Envío que puede terminar en una alerta clínica (RF-06, D-03). La primera petición nunca lleva
 * confirmación; solo se confirman las alertas que se mostraron, y una alerta nueva pide confirmar otra vez.
 */
export function useEnvioConAlertas<B extends object, R>({ momento, enviar, onExito }: Opciones<B, R>) {
  const textos = TEXTOS_ALERTA[momento]
  const [pendiente, setPendiente] = useState<AlertaPendiente<B> | null>(null)
  const [enviando, setEnviando] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [errorMotivo, setErrorMotivo] = useState<string | null>(null)
  const [aviso, setAviso] = useState<string | null>(null)
  const enCurso = useRef(false)
  const enPantalla = useEnPantalla()

  /** Se salió de la página antes de la respuesta: ya no hay formulario ni aviso donde mostrarla. */
  function avisarFuera(e: unknown) {
    if (isApiError(e) && !esResultadoIncierto(e)) {
      // El mensaje del servidor nombra el antecedente o el medicamento: no se muestra sobre la página de otro estudiante.
      toast.error(textos.fuera.sinGuardar, {
        description: e.codigo === 'ALERTA_CLINICA' ? textos.fuera.alerta : textos.fuera.rechazo,
        duration: DURACION_AVISO,
      })
      return
    }
    toast.error(getErrorMessage(e, textos.fuera.fallo), {
      description: textos.fuera.incierto,
      duration: DURACION_AVISO,
    })
  }

  /** Quizá se guardó: el aviso toma el foco, así la tecla que lo envió no lo repite antes de leerlo. */
  function pedirComprobar(e: unknown) {
    setAviso(`${getErrorMessage(e)} ${textos.incierto}`)
  }

  /** Rechaza con el error si no es una alerta clínica ni un resultado incierto: lo muestra el formulario. */
  async function intentar(cuerpo: B): Promise<void> {
    if (enCurso.current) return
    enCurso.current = true
    setEnviando(true)
    setAviso(null)
    try {
      const respuesta = await enviar(cuerpo)
      onExito(respuesta, enPantalla.current)
    } catch (e) {
      if (!enPantalla.current) return avisarFuera(e)
      if (esResultadoIncierto(e)) return pedirComprobar(e)
      if (!esAlertaClinica(e)) throw e
      setError(null)
      setErrorMotivo(null)
      setPendiente({ cuerpo, alertas: e.alertas, nuevas: [] })
    } finally {
      enCurso.current = false
      setEnviando(false)
    }
  }

  async function confirmar(motivo: string | null): Promise<void> {
    if (!pendiente || enCurso.current) return
    enCurso.current = true
    setEnviando(true)
    setError(null)
    setErrorMotivo(null)
    try {
      const respuesta = await enviar({
        ...pendiente.cuerpo,
        alertasConfirmadas: pendiente.alertas.map((a) => a.clave),
        ...(motivo ? { motivoConfirmacion: motivo } : {}),
      })
      setPendiente(null)
      onExito(respuesta, enPantalla.current)
    } catch (e) {
      if (!enPantalla.current) {
        avisarFuera(e)
      } else if (esAlertaClinica(e)) {
        const mostradas = new Set(pendiente.alertas.map((a) => a.clave))
        const nuevas = e.alertas.filter((a) => !mostradas.has(a.clave)).map((a) => a.clave)
        setPendiente({ cuerpo: pendiente.cuerpo, alertas: e.alertas, nuevas })
      } else if (esMotivoRequerido(e)) {
        setErrorMotivo(getErrorMessage(e))
      } else if (esResultadoIncierto(e)) {
        // Al volver a enviar el formulario, la alerta se evalúa y se muestra de nuevo.
        setPendiente(null)
        pedirComprobar(e)
      } else {
        setError(getErrorMessage(e))
      }
    } finally {
      enCurso.current = false
      setEnviando(false)
    }
  }

  function rechazar() {
    if (enCurso.current) return
    setPendiente(null)
    setAviso(textos.rechazado)
  }

  return { intentar, confirmar, rechazar, pendiente, enviando, error, errorMotivo, aviso }
}
