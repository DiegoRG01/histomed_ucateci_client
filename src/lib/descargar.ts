/** Guarda un archivo recibido de la API en la carpeta de descargas del navegador. */
export function descargarArchivo(contenido: Blob, nombre: string) {
  const url = URL.createObjectURL(contenido)
  const enlace = document.createElement('a')
  enlace.href = url
  enlace.download = nombre
  enlace.click()
  // Se libera después: la descarga ya empezó.
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
