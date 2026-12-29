import type { ReactNode } from "react";
import type { UseFormReturn } from "react-hook-form";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Combobox, type ComboboxOption } from "@/components/ui/combobox";
import { ErrorCampo } from "@/components/shared/ErrorCampo";
import { ErrorCarga } from "@/components/shared/ErrorCarga";
import { LeyendaObligatorios } from "@/components/shared/LeyendaObligatorios";
import { useCarreras } from "@/features/catalogos/hooks/useCarreras";
import { useSegurosMedicos } from "@/features/catalogos/hooks/useSegurosMedicos";
import {
  SEXOS,
  SEXO_LABELS,
  TIPOS_SANGRE,
  TIPO_SANGRE_LABELS,
} from "../labels";
import type { EstudianteFormValues } from "../identificacion-schema";
import type { GrupoSanguineo, Sexo } from "../types";

export type { EstudianteFormValues };

type EstudianteFormProps = {
  form: UseFormReturn<EstudianteFormValues, object, EstudianteFormValues>;
  onSubmit: (values: EstudianteFormValues) => Promise<void>;
  onCancel: () => void;
  isPending: boolean;
  /** Fecha máxima de nacimiento (ayer, en formato AAAA-MM-DD). */
  fechaMaxima: string;
};

const SEXO_OPTIONS: ComboboxOption[] = SEXOS.map((sexo) => ({
  value: sexo,
  label: SEXO_LABELS[sexo],
}));

const TIPO_SANGRE_OPTIONS: ComboboxOption[] = TIPOS_SANGRE.map((tipo) => ({
  value: tipo,
  label: TIPO_SANGRE_LABELS[tipo],
}));

function Campo({
  id,
  etiqueta,
  obligatorio = false,
  error,
  children,
}: {
  id: string;
  etiqueta: string;
  obligatorio?: boolean;
  error?: string;
  children: ReactNode;
}) {
  return (
    <div className="space-y-2">
      <Label htmlFor={id} required={obligatorio}>
        {etiqueta}
      </Label>
      {children}
      <ErrorCampo id={`${id}-error`} mensaje={error} />
    </div>
  );
}

/** aria-invalid y el vínculo con el mensaje de error del campo. */
function aria(id: string, error?: string) {
  return {
    "aria-invalid": Boolean(error),
    "aria-describedby": error ? `${id}-error` : undefined,
  };
}

/**
 * Identificación del estudiante (RF-01). El tipo de sangre va al principio porque es un dato
 * crítico. Los obligatorios coinciden con el esquema de identificacion-schema.ts y con el backend.
 */
export function EstudianteForm({
  form,
  onSubmit,
  onCancel,
  isPending,
  fechaMaxima,
}: EstudianteFormProps) {
  const carreras = useCarreras();
  const seguros = useSegurosMedicos();
  const errors = form.formState.errors;
  const validarAlCambiar = { shouldValidate: form.formState.isSubmitted };

  const carreraOptions: ComboboxOption[] = (carreras.data ?? []).map(
    (carrera) => ({
      value: String(carrera.id),
      label: carrera.nombre,
    }),
  );

  const seguroMedicoOptions: ComboboxOption[] = [
    { value: "", label: "Sin seguro médico" },
    ...(seguros.data ?? []).map((seguro) => ({
      value: String(seguro.id),
      label: seguro.nombre,
    })),
  ];

  const carreraId = form.watch("carreraId");
  const seguroMedicoId = form.watch("seguroMedicoId");

  return (
    <form
      onSubmit={form.handleSubmit((v) => onSubmit(v as EstudianteFormValues))}
      className="space-y-4"
      noValidate
    >
      <LeyendaObligatorios />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Campo
          id="matricula"
          etiqueta="Matrícula"
          obligatorio
          error={errors.matricula?.message}
        >
          <Input
            id="matricula"
            {...form.register("matricula")}
            placeholder="Por ejemplo, 20240123"
            autoComplete="off"
            {...aria("matricula", errors.matricula?.message)}
          />
        </Campo>

        <Campo
          id="nombre"
          etiqueta="Nombre"
          obligatorio
          error={errors.nombre?.message}
        >
          <Input
            id="nombre"
            {...form.register("nombre")}
            placeholder="Por ejemplo, María"
            autoComplete="off"
            {...aria("nombre", errors.nombre?.message)}
          />
        </Campo>

        <Campo
          id="apellido"
          etiqueta="Apellido"
          obligatorio
          error={errors.apellido?.message}
        >
          <Input
            id="apellido"
            {...form.register("apellido")}
            placeholder="Por ejemplo, Pérez Gómez"
            autoComplete="off"
            {...aria("apellido", errors.apellido?.message)}
          />
        </Campo>

        <Campo
          id="grupoSanguineo"
          etiqueta="Tipo de sangre"
          obligatorio
          error={errors.grupoSanguineo?.message}
        >
          <Combobox
            id="grupoSanguineo"
            options={TIPO_SANGRE_OPTIONS}
            value={form.watch("grupoSanguineo")}
            onChange={(value) =>
              form.setValue(
                "grupoSanguineo",
                value as GrupoSanguineo,
                validarAlCambiar,
              )
            }
            placeholder="Seleccione el tipo de sangre"
            searchPlaceholder="Buscar tipo de sangre…"
            emptyText="No hay tipos de sangre con ese valor."
            {...aria("grupoSanguineo", errors.grupoSanguineo?.message)}
          />
        </Campo>

        <Campo
          id="cedula"
          etiqueta="Cédula"
          obligatorio
          error={errors.cedula?.message}
        >
          <Input
            id="cedula"
            {...form.register("cedula")}
            placeholder="Por ejemplo, 001-1234567-8"
            autoComplete="off"
            {...aria("cedula", errors.cedula?.message)}
          />
        </Campo>

        <Campo
          id="fechaNacimiento"
          etiqueta="Fecha de nacimiento"
          obligatorio
          error={errors.fechaNacimiento?.message}
        >
          <Input
            id="fechaNacimiento"
            type="date"
            max={fechaMaxima}
            {...form.register("fechaNacimiento")}
            {...aria("fechaNacimiento", errors.fechaNacimiento?.message)}
          />
        </Campo>

        <Campo
          id="sexo"
          etiqueta="Sexo"
          obligatorio
          error={errors.sexo?.message}
        >
          <Combobox
            id="sexo"
            options={SEXO_OPTIONS}
            value={form.watch("sexo")}
            onChange={(value) =>
              form.setValue("sexo", value as Sexo, validarAlCambiar)
            }
            placeholder="Seleccione el sexo"
            searchPlaceholder="Buscar…"
            emptyText="No hay opciones con ese texto."
            {...aria("sexo", errors.sexo?.message)}
          />
        </Campo>

        <Campo
          id="email"
          etiqueta="Correo electrónico"
          obligatorio
          error={errors.email?.message}
        >
          <Input
            id="email"
            type="email"
            {...form.register("email")}
            placeholder="Por ejemplo, nombre@dominio.com"
            autoComplete="off"
            {...aria("email", errors.email?.message)}
          />
        </Campo>

        <Campo
          id="telefono"
          etiqueta="Teléfono (opcional)"
          error={errors.telefono?.message}
        >
          <Input
            id="telefono"
            type="tel"
            inputMode="tel"
            {...form.register("telefono")}
            placeholder="Por ejemplo, 809-555-0101"
            autoComplete="off"
            {...aria("telefono", errors.telefono?.message)}
          />
        </Campo>

        <Campo
          id="carreraId"
          etiqueta="Carrera"
          obligatorio
          error={errors.carreraId?.message}
        >
          <Combobox
            id="carreraId"
            options={carreraOptions}
            value={carreraId ? String(carreraId) : ""}
            onChange={(value) =>
              form.setValue("carreraId", Number(value), validarAlCambiar)
            }
            placeholder="Seleccione la carrera"
            searchPlaceholder="Buscar carrera…"
            emptyText="No hay carreras con ese nombre."
            disabled={carreras.data === undefined}
            {...aria("carreraId", errors.carreraId?.message)}
          />
          {carreras.isError && (
            <ErrorCarga
              error={carreras.error}
              contexto="No se pudieron cargar las carreras"
              onReintentar={() => void carreras.refetch()}
              reintentando={carreras.isFetching}
            />
          )}
        </Campo>

        <Campo
          id="seguroMedicoId"
          etiqueta="Seguro médico (opcional)"
          error={errors.seguroMedicoId?.message}
        >
          <Combobox
            id="seguroMedicoId"
            options={seguroMedicoOptions}
            value={seguroMedicoId ? String(seguroMedicoId) : ""}
            onChange={(value) =>
              form.setValue(
                "seguroMedicoId",
                value === "" ? null : Number(value),
                validarAlCambiar,
              )
            }
            placeholder={
              seguros.data === undefined
                ? "Seguro médico sin cargar"
                : "Sin seguro médico"
            }
            searchPlaceholder="Buscar seguro…"
            emptyText="No hay seguros con ese nombre."
            disabled={seguros.data === undefined}
            {...aria("seguroMedicoId", errors.seguroMedicoId?.message)}
          />
          {seguros.isError && (
            <ErrorCarga
              error={seguros.error}
              contexto="No se pudieron cargar los seguros médicos"
              onReintentar={() => void seguros.refetch()}
              reintentando={seguros.isFetching}
            />
          )}
        </Campo>
      </div>

      <div className="flex justify-end gap-2">
        <Button type="button" variant="outline" onClick={onCancel}>
          Cancelar
        </Button>
        <Button type="submit" disabled={isPending}>
          {isPending ? "Guardando…" : "Guardar identificación"}
        </Button>
      </div>
    </form>
  );
}
