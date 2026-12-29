/** Variables propias del cliente. Se fijan al compilar; las demás se describen en .env.example. */
interface ImportMetaEnv {
  /** 'true' solo en la compilación de la evaluación: activa el cronometraje (LINEAMIENTOS §7, punto 1). */
  readonly VITE_CRONOMETRAJE?: string
}
