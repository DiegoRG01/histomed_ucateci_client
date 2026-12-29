import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";

import { isApiError } from "@/lib/api-client";
import { mapApiErrorToForm } from "@/lib/form-errors";
import { useVolver } from "@/hooks/use-volver";
import { CLAVES_ESTUDIANTE } from "../query-keys";
import { useEstudiantes } from "../hooks/use-estudiantes";
import type {
  CreateEstudianteRequest,
  EstudianteResponse,
  GrupoSanguineo,
  Sexo,
} from "../types";
import {
  CAMPOS_IDENTIFICACION,
  MENSAJES_IDENTIFICACION,
  identificacionSchema,
  ultimaFechaNacimientoIso,
  type EstudianteFormValues,
} from "../identificacion-schema";
import { EstudianteForm } from "./EstudianteForm";

const FORM_DEFAULT_VALUES: EstudianteFormValues = {
  matricula: "",
  cedula: "",
  nombre: "",
  apellido: "",
  fechaNacimiento: "",
  sexo: "",
  grupoSanguineo: "",
  email: "",
  telefono: "",
  carreraId: 0,
  seguroMedicoId: null,
};

function resetValuesFrom(row: EstudianteResponse): EstudianteFormValues {
  return {
    matricula: row.matricula,
    cedula: row.cedula,
    nombre: row.nombre,
    apellido: row.apellido,
    fechaNacimiento: row.fechaNacimiento,
    sexo: row.sexo as Sexo,
    grupoSanguineo: row.grupoSanguineo as GrupoSanguineo,
    email: row.email,
    // El teléfono es opcional: el servidor lo envía como null si no se registró.
    telefono: row.telefono ?? "",
    carreraId: row.carreraId,
    seguroMedicoId: row.seguroMedicoId,
  };
}

type IdentificacionTabProps = {
  estudiante: EstudianteResponse | null;
  /** Se llama tras registrar o actualizar la identificación. */
  onGuardado: (result: EstudianteResponse) => void;
};

/** Pestaña «Identificación» del estudiante (RF-01). */
export function IdentificacionTab({
  estudiante,
  onGuardado,
}: IdentificacionTabProps) {
  const queryClient = useQueryClient();
  const volver = useVolver("/estudiantes");
  const createMutation = useEstudiantes.useCreate();
  const updateMutation = useEstudiantes.useUpdate();

  const form = useForm<EstudianteFormValues>({
    resolver: zodResolver(identificacionSchema),
    defaultValues: estudiante
      ? resetValuesFrom(estudiante)
      : FORM_DEFAULT_VALUES,
  });

  useEffect(() => {
    if (estudiante && !form.formState.isDirty)
      form.reset(resetValuesFrom(estudiante));
  }, [estudiante, form]);

  async function onSubmit(values: EstudianteFormValues) {
    const body: CreateEstudianteRequest = {
      matricula: values.matricula,
      cedula: values.cedula,
      nombre: values.nombre,
      apellido: values.apellido,
      fechaNacimiento: values.fechaNacimiento,
      sexo: values.sexo as Sexo,
      grupoSanguineo: values.grupoSanguineo as GrupoSanguineo,
      email: values.email,
      telefono: values.telefono || undefined,
      carreraId: values.carreraId,
      seguroMedicoId: values.seguroMedicoId ?? undefined,
    };
    try {
      if (estudiante) {
        const updated = await updateMutation.mutateAsync({
          id: estudiante.id,
          body,
        });
        // Si falla la relectura, la pantalla muestra lo que el servidor confirmó y no lo anterior.
        queryClient.setQueryData(CLAVES_ESTUDIANTE.estudiante(updated.id), updated);
        toast.success("Identificación del estudiante actualizada");
        form.reset(resetValuesFrom(updated));
        onGuardado(updated);
      } else {
        const created = await createMutation.mutateAsync(body);
        queryClient.setQueryData(CLAVES_ESTUDIANTE.estudiante(created.id), created);
        toast.success(
          "Estudiante registrado. Ahora registre sus alergias, condiciones preexistentes y contactos de emergencia.",
        );
        onGuardado(created);
      }
    } catch (error) {
      // 409: matrícula o cédula repetida. Se marca el campo para que se vea qué corregir. Se busca
      // «con la matrícula» / «con la cédula» porque el mensaje de cédula repetida también menciona la
      // matrícula (en «búsquelo por nombre o matrícula») y el 409 genérico habla de «matrículas».
      if (isApiError(error) && error.status === 409 && !error.fieldErrors?.length) {
        if (/con la matr[ií]cula/i.test(error.message)) {
          form.setError(
            "matricula",
            { message: MENSAJES_IDENTIFICACION.matriculaRepetida },
            { shouldFocus: true },
          );
          return;
        }
        if (/con la c[eé]dula/i.test(error.message)) {
          form.setError(
            "cedula",
            { message: MENSAJES_IDENTIFICACION.cedulaRepetida },
            { shouldFocus: true },
          );
          return;
        }
      }
      mapApiErrorToForm(error, form.setError, CAMPOS_IDENTIFICACION);
    }
  }

  return (
    <EstudianteForm
      form={form}
      onSubmit={onSubmit}
      onCancel={volver}
      // Ya registrado, el botón no vuelve a activarse mientras se abre la página de edición.
      isPending={createMutation.isPending || createMutation.isSuccess || updateMutation.isPending}
      fechaMaxima={ultimaFechaNacimientoIso()}
    />
  );
}
