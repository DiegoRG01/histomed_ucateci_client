import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { z } from 'zod/v4'
import { zodResolver } from '@hookform/resolvers/zod'
import { toast } from 'sonner'

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { ErrorCarga } from '@/components/shared/ErrorCarga'
import { mapApiErrorToForm } from '@/lib/form-errors'
import { useMedicoReferencia, useSaveMedicoReferencia } from '../hooks/use-medico-referencia'
import type { MedicoReferenciaRequest, MedicoReferenciaResponse } from '../types'
import { MedicoReferenciaForm, type MedicoReferenciaFormValues } from './MedicoReferenciaForm'

const medicoReferenciaSchema = z.object({
  nombre: z.string().trim().min(1, 'Escriba el nombre del médico de referencia.'),
  especialidad: z
    .string()
    .max(100, 'La especialidad admite como máximo 100 caracteres; acórtela.'),
  telefono: z.string().max(20, 'El teléfono admite como máximo 20 caracteres; acórtelo.'),
  hospitalClinica: z.string(),
})

const FORM_DEFAULT_VALUES: MedicoReferenciaFormValues = {
  nombre: '',
  especialidad: '',
  telefono: '',
  hospitalClinica: '',
}

function resetValuesFrom(
  row: MedicoReferenciaResponse | null,
): MedicoReferenciaFormValues {
  return {
    nombre: row?.nombre ?? '',
    especialidad: row?.especialidad ?? '',
    telefono: row?.telefono ?? '',
    hospitalClinica: row?.hospitalClinica ?? '',
  }
}

type MedicoReferenciaSectionProps = {
  estudianteId: number
}

export function MedicoReferenciaSection({ estudianteId }: MedicoReferenciaSectionProps) {
  const { data, isPending, isError, error, refetch, isFetching } = useMedicoReferencia(estudianteId)
  const saveMutation = useSaveMedicoReferencia(estudianteId)

  const form = useForm<MedicoReferenciaFormValues>({
    resolver: zodResolver(medicoReferenciaSchema),
    defaultValues: FORM_DEFAULT_VALUES,
  })

  useEffect(() => {
    if (data !== undefined && !form.formState.isDirty) {
      form.reset(resetValuesFrom(data))
    }
  }, [data, form])

  async function onSubmit(values: MedicoReferenciaFormValues) {
    const body: MedicoReferenciaRequest = {
      nombre: values.nombre,
      ...(values.especialidad ? { especialidad: values.especialidad } : {}),
      ...(values.telefono ? { telefono: values.telefono } : {}),
      ...(values.hospitalClinica ? { hospitalClinica: values.hospitalClinica } : {}),
    }
    try {
      const saved = await saveMutation.mutateAsync(body)
      toast.success('Médico de referencia guardado')
      form.reset(resetValuesFrom(saved))
    } catch (error) {
      mapApiErrorToForm(error, form.setError, ['nombre', 'especialidad', 'telefono', 'hospitalClinica'])
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Médico de referencia</CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        {isError && (
          <ErrorCarga
            error={error}
            contexto="No se pudo cargar el médico de referencia"
            onReintentar={() => void refetch()}
            reintentando={isFetching}
          />
        )}
        {isPending && <Skeleton className="h-64 w-full" />}
        {/* `null` es «no tiene» (404). Sin respuesta no hay formulario: guardarlo vacío sustituiría lo registrado. */}
        {data !== undefined && (
          <MedicoReferenciaForm
            form={form}
            onSubmit={onSubmit}
            isPending={saveMutation.isPending}
          />
        )}
      </CardContent>
    </Card>
  )
}
