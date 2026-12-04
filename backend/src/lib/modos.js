// Modalidades de análisis que puede usar cada perfil (RF03 y RF10), configurables en el panel.
// «ambos» analiza la foto con los dos modelos y da el resultado combinado (promedio).
import { query } from '../db/pool.js';

export const MODES = ['ambos', 'mobilenet_v2', 'efficientnet_b0'];
const DEFAULTS = { productor: ['ambos'], especialista: ['ambos', 'mobilenet_v2', 'efficientnet_b0'] };

/** Convierte «ambos,mobilenet_v2» en una lista válida sin repetidos; vacía si no hay ninguna válida. */
export function parseModes(value) {
  return [...new Set(String(value ?? '').split(',').map((m) => m.trim()).filter((m) => MODES.includes(m)))];
}

/** Modalidades permitidas y la elegida por defecto para un usuario (sin sesión: las del productor). */
export async function modesFor(user) {
  if (user?.role === 'admin') return { perfil: 'admin', permitidos: [...MODES], defecto: 'ambos' };
  const perfil = user?.perfil === 'especialista' ? 'especialista' : 'productor';
  const { rows } = await query('SELECT value FROM settings WHERE key = $1', [`modos_${perfil}`]);
  const list = parseModes(rows[0]?.value);
  const permitidos = list.length ? list : DEFAULTS[perfil];
  return { perfil, permitidos, defecto: permitidos[0] };
}
