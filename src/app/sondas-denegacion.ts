import type { Permiso } from './permissions'

type Parametros = Readonly<Partial<Record<string, string>>>

const idDe = (p: Parametros) => (p.id && /^\d+$/.test(p.id) ? p.id : null)
const historia = (p: Parametros) => (idDe(p) ? `/estudiantes/${idDe(p)}/datos-criticos` : '/estudiantes?size=1')

/**
 * GET que protege cada permiso en el servidor. RoleGuard lo pide UNA vez cuando alguien abre una ruta prohibida, para que
 * el servidor registre el intento (RF-08, CP-03, CP-05). null: ningún GET se niega exactamente a los mismos roles.
 * El tipo obliga a decidirlo para cada permiso nuevo. Cada GET admite solo roles que tienen el permiso: si no lo tiene
 * ninguno de los de la cuenta, el servidor también la niega.
 */
export const SONDAS_DENEGACION: Record<Permiso, (p: Parametros) => string | null> = {
  inicio: () => null,
  estudiantesBuscarVer: historia,
  estudiantesRegistrar: () => '/estudiantes?size=1',
  estudiantesDesactivar: () => '/estudiantes?size=1',
  historiaEditar: historia,
  catalogosEstudiante: () => '/catalogos/carreras',
  // El servidor enmascara el token del carné en la ruta que guarda.
  carne: (p) => (p.token ? `/carne/${encodeURIComponent(p.token)}` : null),
  visitas: (p) => (idDe(p) ? `/visitas/${idDe(p)}` : '/visitas?size=1'),
  // Página del instrumento de medición, sin endpoint propio.
  cronometraje: () => null,
  catalogoMedicamentosVer: () => '/medicamentos',
  inventarioGestionar: () => '/insumos',
  // Los GET de tipos y unidades también los usa enfermería: no los niega. /insumos es solo de almacén.
  catalogosInventario: () => '/insumos',
  alertasExistenciaMinima: () => '/insumos',
  donaciones: () => '/campanias-donacion?size=1',
  donacionesGestionar: () => null,
  donacionesAprobar: () => null,
  requisiciones: () => '/ordenes-requisicion?size=1',
  requisicionesAprobar: () => null,
  reportes: () => '/reportes/visitas-por-mes',
  bitacora: () => '/auditoria?size=1',
  usuarios: () => '/usuarios',
  miHistoria: () => '/mi-historia',
}
