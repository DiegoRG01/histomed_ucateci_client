import { useState } from 'react'
import { PencilIcon, PlusIcon, UserCheckIcon, UserXIcon } from 'lucide-react'
import { toast } from 'sonner'

import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { DataTable, type Column } from '@/components/shared/DataTable'
import { PageHeader } from '@/components/shared/PageHeader'
import { FormDialog } from '@/components/shared/FormDialog'
import { ConfirmDeleteDialog } from '@/components/shared/ConfirmDeleteDialog'
import { getErrorMessage } from '@/lib/form-errors'
import { useAuth } from '@/features/auth/hooks/useAuth'
import { ROL_ETIQUETAS } from '@/types/role'
import {
  useActivarUsuario,
  useCreateUsuario,
  useDesactivarUsuario,
  useUpdateUsuario,
  useUsuarios,
} from '../hooks/useUsuarios'
import type { Usuario } from '../types'
import type { UsuarioFormValues } from '../usuario-schemas'
import { UsuarioForm, type UsuarioFormMode } from './UsuarioForm'

type Dialogo = { mode: UsuarioFormMode; usuario: Usuario | null; clave: number }

/**
 * Gestión de usuarios (RF-07, D-07): alta, edición, cambio de roles, desactivación y reactivación.
 * El backend protege al último usuario de administración y a la propia cuenta; aquí se muestra su
 * mensaje tal cual.
 */
export function UsuarioListPage() {
  const { user } = useAuth()
  // El contenido se conserva al cerrar para que el diálogo no cambie de título durante la animación.
  const [dialogo, setDialogo] = useState<Dialogo | null>(null)
  const [abierto, setAbierto] = useState(false)

  const { data, isLoading, isError, error, refetch } = useUsuarios()
  const createMutation = useCreateUsuario()
  const updateMutation = useUpdateUsuario()
  const desactivarMutation = useDesactivarUsuario()
  const activarMutation = useActivarUsuario()

  const esPropia = (row: Usuario) => !!user && row.username === user.username

  function abrir(mode: UsuarioFormMode, usuario: Usuario | null = null) {
    // La clave nueva remonta el formulario con valores limpios en cada apertura.
    setDialogo((prev) => ({ mode, usuario, clave: (prev?.clave ?? 0) + 1 }))
    setAbierto(true)
  }

  async function guardar(values: UsuarioFormValues) {
    if (!dialogo) return
    const { roles } = values
    const estudianteId = roles.includes('ESTUDIANTE') ? values.estudianteId : null

    if (dialogo.mode === 'crear') {
      await createMutation.mutateAsync({
        username: values.username,
        password: values.password,
        nombreCompleto: values.nombreCompleto,
        email: values.email,
        roles,
        estudianteId,
      })
      toast.success('Usuario creado')
    } else if (dialogo.usuario) {
      await updateMutation.mutateAsync({
        id: dialogo.usuario.id,
        body: {
          nombreCompleto: values.nombreCompleto,
          email: values.email,
          roles,
          estudianteId,
          // Solo se envía si administración escribió una nueva (B5: nunca se muestra la actual).
          ...(values.password ? { password: values.password } : {}),
        },
      })
      toast.success('Cambios guardados')
    }
    setAbierto(false)
  }

  async function desactivar(row: Usuario) {
    try {
      await desactivarMutation.mutateAsync(row.id)
      toast.success('Usuario desactivado')
    } catch (err) {
      toast.error(getErrorMessage(err, 'No se pudo desactivar el usuario'))
    }
  }

  async function reactivar(row: Usuario) {
    try {
      await activarMutation.mutateAsync(row.id)
      toast.success('Usuario reactivado')
    } catch (err) {
      toast.error(getErrorMessage(err, 'No se pudo reactivar el usuario'))
    }
  }

  const columns: Column<Usuario>[] = [
    {
      header: 'Nombre de usuario',
      cell: (row) => (
        <span>
          {row.username}
          {esPropia(row) ? <span className="ml-1 text-xs text-muted-foreground">(usted)</span> : null}
        </span>
      ),
    },
    { header: 'Nombre completo', cell: (row) => row.nombreCompleto },
    { header: 'Correo electrónico', cell: (row) => row.email },
    {
      header: 'Roles',
      cell: (row) =>
        row.roles.length > 0 ? (
          // Si no caben, pasan a otra línea: cuatro seguidas le quitarían sitio a «Acciones».
          <ul className="flex max-w-52 flex-wrap gap-1">
            {row.roles.map((rol) => (
              <li key={rol} className="flex">
                <Badge variant="info">{ROL_ETIQUETAS[rol]}</Badge>
              </li>
            ))}
          </ul>
        ) : (
          <Badge variant="outline" title="Edite el usuario y márquele al menos un rol.">
            Sin rol válido
          </Badge>
        ),
    },
    {
      header: 'Estudiante vinculado',
      cell: (row) =>
        row.estudianteId ? (
          <span title={row.estudianteNombre ?? undefined}>
            {row.estudianteMatricula ?? `Registro ${row.estudianteId}`}
          </span>
        ) : (
          <span className="text-muted-foreground">—</span>
        ),
    },
    {
      header: 'Estado',
      cell: (row) => (
        <Badge variant={row.habilitado ? 'success' : 'neutral'}>
          {row.habilitado ? 'Activo' : 'Desactivado'}
        </Badge>
      ),
    },
  ]

  function acciones(row: Usuario) {
    return (
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" size="sm" onClick={() => abrir('editar', row)}>
          <PencilIcon className="size-4" />
          Editar
        </Button>
        {row.habilitado ? (
          // La propia cuenta no se puede desactivar (el backend también lo rechaza).
          esPropia(row) ? null : (
            <ConfirmDeleteDialog
              trigger={
                <Button variant="outline" size="sm">
                  <UserXIcon className="size-4" />
                  Desactivar
                </Button>
              }
              title={`¿Desactivar a ${row.username}?`}
              description="El usuario no podrá iniciar sesión hasta que lo reactive, y su sesión abierta se cerrará."
              onConfirm={() => void desactivar(row)}
              isPending={desactivarMutation.isPending}
            />
          )
        ) : (
          <ConfirmDeleteDialog
            trigger={
              <Button variant="outline" size="sm">
                <UserCheckIcon className="size-4" />
                Reactivar
              </Button>
            }
            title={`¿Reactivar a ${row.username}?`}
            description="El usuario podrá volver a iniciar sesión con su contraseña actual y los roles que tiene asignados."
            onConfirm={() => void reactivar(row)}
            isPending={activarMutation.isPending}
            confirmLabel="Reactivar"
            pendingLabel="Reactivando…"
            confirmVariant="default"
          />
        )}
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Usuarios"
        action={
          <Button onClick={() => abrir('crear')}>
            <PlusIcon className="size-4" />
            Nuevo usuario
          </Button>
        }
      />

      {isError ? (
        <div role="alert" className="space-y-2 rounded-md border border-destructive/30 bg-card p-4">
          <p className="text-sm text-destructive">
            {getErrorMessage(error, 'No se pudo cargar la lista de usuarios')}
          </p>
          <Button variant="outline" size="sm" onClick={() => refetch()}>
            Reintentar
          </Button>
        </div>
      ) : (
        <DataTable
          columns={columns}
          data={data ?? []}
          isLoading={isLoading}
          emptyMessage="No hay usuarios registrados. Use «Nuevo usuario» para crear el primero."
          rowActions={acciones}
        />
      )}

      <FormDialog
        open={abierto}
        onOpenChange={setAbierto}
        title={dialogo?.mode === 'editar' ? 'Editar usuario' : 'Nuevo usuario'}
      >
        {dialogo ? (
          <UsuarioForm
            key={dialogo.clave}
            mode={dialogo.mode}
            usuario={dialogo.usuario}
            esCuentaPropia={!!dialogo.usuario && esPropia(dialogo.usuario)}
            onSubmit={guardar}
            onCancel={() => setAbierto(false)}
          />
        ) : null}
      </FormDialog>
    </div>
  )
}
