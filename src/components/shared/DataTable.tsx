import type { ReactNode } from "react"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Skeleton } from "@/components/ui/skeleton"
import { SinDatos } from "./SinDatos"
import { cn } from "@/lib/utils"

type Column<T> = {
  header: string
  cell: (row: T) => ReactNode
}

/** En una pantalla estrecha la tabla se desplaza de lado: las acciones siguen a la vista, a la derecha. */
const ACCIONES_FIJAS = "max-md:sticky max-md:right-0"

type DataTableProps<T> = {
  columns: Column<T>[]
  data: T[]
  isLoading?: boolean
  emptyMessage?: string
  rowActions?: (row: T) => ReactNode
}

/**
 * Por el id del registro, no por su posición: si la lista cambia con una ventana de la fila abierta (p. ej. «Eliminar»),
 * esa ventana no puede pasar a ser de otro registro.
 */
function claveDeFila(row: unknown, indice: number): string | number {
  const id = (row as { id?: unknown } | null)?.id
  return typeof id === "number" || typeof id === "string" ? id : indice
}

function DataTable<T>({
  columns,
  data,
  isLoading = false,
  emptyMessage = "No hay registros",
  rowActions,
}: DataTableProps<T>) {
  const allColumns: (Column<T> & { className?: string })[] = rowActions
    ? [...columns, { header: "Acciones", cell: rowActions, className: ACCIONES_FIJAS }]
    : columns

  if (isLoading) {
    return (
      <Table>
        <TableHeader>
          <TableRow>
            {allColumns.map((col) => (
              <TableHead key={col.header} className={col.className}>{col.header}</TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {Array.from({ length: 4 }).map((_, i) => (
            <TableRow key={i}>
              {allColumns.map((col) => (
                <TableCell key={col.header}>
                  <Skeleton className="h-4 w-full" />
                </TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    )
  }

  // Sin la tabla: en una pantalla estrecha, el mensaje quedaría fuera de la vista, centrado entre columnas vacías.
  if (data.length === 0) {
    return (
      <div className="rounded-xl border bg-card shadow-sm in-data-[slot=card]:rounded-lg in-data-[slot=card]:shadow-none">
        <SinDatos mensaje={emptyMessage} />
      </div>
    )
  }

  return (
    <Table>
      <TableHeader>
        <TableRow>
          {allColumns.map((col) => (
            <TableHead key={col.header} className={col.className}>{col.header}</TableHead>
          ))}
        </TableRow>
      </TableHeader>
      <TableBody>
        {data.map((row, rowIndex) => (
          <TableRow key={claveDeFila(row, rowIndex)}>
            {allColumns.map((col) => (
              <TableCell key={col.header} className={cn(col.className, col.className && "max-md:bg-card")}>
                {col.cell(row)}
              </TableCell>
            ))}
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}

export { DataTable }
export type { Column, DataTableProps }
