import { useState } from 'react'
import { useForm, useWatch, type Path } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'

import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { LeyendaObligatorios } from '@/components/shared/LeyendaObligatorios'
import { getErrorMessage } from '@/lib/form-errors'
import { isApiError } from '@/lib/api-client'
import { ROLES, ROL_ETIQUETAS } from '@/types/role'
import {
  PASSWORD_MIN,
  crearUsuarioSchema,
  editarUsuarioSchema,
  type UsuarioFormValues,
} from '../usuario-schemas'
import type { Usuario } from '../types'
import { EstudianteVinculableSelect, type EstudianteSeleccionado } from './EstudianteVinculableSelect'

export type UsuarioFormMode = 'crear' | 'editar'

type UsuarioFormProps = {
  mode: UsuarioFormMode
  /** Usuario que se edita (modo editar). */
  usuario?: Usuario | null
  /** La cuenta que se edita es la de quien inició sesión: no puede cambiar su propio rol. */
  esCuentaPropia?: boolean
  /** Guarda los datos; si el servidor rechaza, debe lanzar el error para mostrarlo en el formulario. */
  onSubmit: (values: UsuarioFormValues) => Promise<void>
  onCancel: () => void
}

const CAMPOS: ReadonlyArray<Path<UsuarioFormValues>> = [
  'username',
  'password',
  'nombreCompleto',
  'email',
  'rol',
  'estudianteId',
]

function esCampo(nombre: string): nombre is Path<UsuarioFormValues> {
  return (CAMPOS as readonly string[]).includes(nombre)
}

function valoresIniciales(usuario: Usuario | null | undefined): UsuarioFormValues {
  return {
    username: usuario?.username ?? '',
    password: '',
    nombreCompleto: usuario?.nombreCompleto ?? '',
    email: usuario?.email ?? '',
    rol: usuario?.rol ?? '',
    estudianteId: usuario?.estudianteId ?? null,
  }
}

function estudianteInicial(usuario: Usuario | null | undefined): EstudianteSeleccionado | null {
  if (!usuario?.estudianteId) return null
  return {
    id: usuario.estudianteId,
    matricula: usuario.estudianteMatricula ?? usuario.username,
    nombreCompleto: usuario.estudianteNombre ?? usuario.nombreCompleto,
  }
}

/**
 * Alta y edición de usuarios (RF-07, D-07). Un solo rol; la cuenta ESTUDIANTE se vincula a su
 * registro y su nombre de usuario es la matrícula. Campos obligatorios marcados (RNF-10) y mensajes
 * que dicen cómo corregir (RNF-08). La contraseña nunca se muestra (B5).
 */
export function UsuarioForm({
  mode,
  usuario = null,
  esCuentaPropia = false,
  onSubmit,
  onCancel,
}: UsuarioFormProps) {
  const esEdicion = mode === 'editar'
  const form = useForm<UsuarioFormValues>({
    resolver: zodResolver(esEdicion ? editarUsuarioSchema : crearUsuarioSchema),
    defaultValues: valoresIniciales(usuario),
  })
  const [estudiante, setEstudiante] = useState<EstudianteSeleccionado | null>(() =>
    estudianteInicial(usuario),
  )

  const rol = useWatch({ control: form.control, name: 'rol' })
  const esEstudiante = rol === 'ESTUDIANTE'
  const usernameBloqueado = esEdicion || esEstudiante
  const errorGeneral = form.formState.errors.root?.servidor?.message

  /** Al soltar al estudiante, el nombre que se copió de él no puede quedar en la cuenta de otra persona. */
  function borrarNombreCopiado() {
    if (estudiante && form.getValues('nombreCompleto').trim() === estudiante.nombreCompleto.trim()) {
      form.setValue('nombreCompleto', '', { shouldDirty: true })
    }
  }

  function cambiarRol(nuevo: string) {
    const validar = form.formState.isSubmitted
    form.setValue('rol', nuevo, { shouldDirty: true, shouldValidate: validar })
    if (nuevo !== 'ESTUDIANTE' && estudiante) {
      // Solo las cuentas ESTUDIANTE llevan vínculo (D-07).
      setEstudiante(null)
      form.setValue('estudianteId', null, { shouldDirty: true })
      if (!esEdicion) {
        form.setValue('username', '', { shouldDirty: true })
        borrarNombreCopiado()
      }
    }
    if (validar) void form.trigger(['username', 'estudianteId'])
  }

  function cambiarEstudiante(seleccion: EstudianteSeleccionado | null) {
    const validar = form.formState.isSubmitted
    borrarNombreCopiado()
    setEstudiante(seleccion)
    form.setValue('estudianteId', seleccion?.id ?? null, {
      shouldDirty: true,
      shouldValidate: validar,
    })
    if (!seleccion) {
      if (!esEdicion) form.setValue('username', '', { shouldDirty: true })
      return
    }
    if (!esEdicion) {
      // D-07: el nombre de usuario del estudiante es su matrícula (el backend también lo exige).
      form.setValue('username', seleccion.matricula, { shouldDirty: true, shouldValidate: validar })
    }
    if (!form.getValues('nombreCompleto').trim()) {
      form.setValue('nombreCompleto', seleccion.nombreCompleto, {
        shouldDirty: true,
        shouldValidate: validar,
      })
    }
  }

  async function enviar(values: UsuarioFormValues) {
    form.clearErrors('root.servidor')
    try {
      await onSubmit(values)
    } catch (error) {
      // Errores de campo del servidor junto a su campo; el resto (por ejemplo, la protección del
      // último usuario de administración) arriba de los botones, con el mensaje del servidor.
      const deCampos = isApiError(error) ? (error.fieldErrors ?? []) : []
      const sinCampo: string[] = []
      for (const fe of deCampos) {
        if (esCampo(fe.field)) form.setError(fe.field, { message: fe.message })
        else if (fe.message) sinCampo.push(fe.message)
      }
      if (deCampos.length === 0 || sinCampo.length > 0) {
        form.setError('root.servidor', {
          message: deCampos.length === 0 ? getErrorMessage(error) : sinCampo.join(' '),
        })
      }
    }
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(enviar)} className="space-y-4" noValidate>
        <LeyendaObligatorios />

        <FormField
          control={form.control}
          name="rol"
          render={({ field }) => (
            <FormItem>
              <FormLabel required>Rol</FormLabel>
              <Select value={field.value} onValueChange={cambiarRol} disabled={esCuentaPropia}>
                <FormControl>
                  <SelectTrigger className="w-full" onBlur={field.onBlur}>
                    <SelectValue placeholder="Seleccione el rol" />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  {ROLES.map((r) => (
                    <SelectItem key={r} value={r}>
                      {ROL_ETIQUETAS[r]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {esCuentaPropia ? (
                <FormDescription>
                  No puede cambiar su propio rol. Si hace falta, pídaselo a otro usuario de
                  administración.
                </FormDescription>
              ) : null}
              <FormMessage />
            </FormItem>
          )}
        />

        {esEstudiante ? (
          <FormField
            control={form.control}
            name="estudianteId"
            render={() => (
              <FormItem>
                <FormLabel required>Estudiante vinculado</FormLabel>
                <FormControl>
                  <EstudianteVinculableSelect
                    value={estudiante}
                    onChange={cambiarEstudiante}
                    estudiantePropioId={usuario?.estudianteId ?? null}
                  />
                </FormControl>
                <FormDescription>
                  Solo se muestran la matrícula y el nombre. Si el estudiante no aparece, pida a
                  enfermería que lo registre primero.
                </FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />
        ) : null}

        <FormField
          control={form.control}
          name="username"
          render={({ field }) => (
            <FormItem>
              <FormLabel required={!usernameBloqueado}>Nombre de usuario</FormLabel>
              <FormControl>
                <Input
                  {...field}
                  readOnly={usernameBloqueado}
                  aria-readonly={usernameBloqueado}
                  className={usernameBloqueado ? 'bg-muted placeholder:text-muted-foreground' : undefined}
                  autoComplete="off"
                  placeholder={esEstudiante ? 'Matrícula del estudiante' : undefined}
                />
              </FormControl>
              {esEdicion ? (
                <FormDescription>El nombre de usuario no se puede cambiar.</FormDescription>
              ) : esEstudiante ? (
                <FormDescription>
                  Se completa con la matrícula del estudiante vinculado.
                </FormDescription>
              ) : null}
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="nombreCompleto"
          render={({ field }) => (
            <FormItem>
              <FormLabel required>Nombre completo</FormLabel>
              <FormControl>
                <Input {...field} autoComplete="off" placeholder="Nombre y apellidos" />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="email"
          render={({ field }) => (
            <FormItem>
              <FormLabel required>Correo electrónico</FormLabel>
              <FormControl>
                <Input {...field} type="email" autoComplete="off" placeholder="nombre@ucateci.edu.do" />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="password"
          render={({ field }) => (
            <FormItem>
              <FormLabel required={!esEdicion}>
                {esEdicion ? 'Nueva contraseña' : 'Contraseña'}
              </FormLabel>
              <FormControl>
                <Input {...field} type="password" autoComplete="new-password" />
              </FormControl>
              <FormDescription>
                {esEdicion
                  ? `Déjela en blanco para conservar la actual. Si escribe una nueva, debe tener al menos ${PASSWORD_MIN} caracteres.`
                  : `Mínimo ${PASSWORD_MIN} caracteres.`}
                {esEdicion && esCuentaPropia
                  ? ' Si cambia su propia contraseña, su sesión se cerrará y tendrá que entrar con la nueva.'
                  : null}
              </FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />

        {errorGeneral ? (
          <p role="alert" className="text-sm text-destructive">
            {errorGeneral}
          </p>
        ) : null}

        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" onClick={onCancel}>
            Cancelar
          </Button>
          <Button type="submit" disabled={form.formState.isSubmitting}>
            {form.formState.isSubmitting
              ? 'Guardando…'
              : esEdicion
                ? 'Guardar cambios'
                : 'Crear usuario'}
          </Button>
        </div>
      </form>
    </Form>
  )
}
