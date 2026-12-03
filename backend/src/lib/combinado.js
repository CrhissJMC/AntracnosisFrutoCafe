// Resultado combinado de «Comparar ambos» (03/12/2026): promedio de las probabilidades de los dos modelos.
// En el conjunto de prueba (568 fotos) detecta el 90,7 % de los frutos con antracnosis con 25 falsas alarmas y solo
// 2 frutos enfermos dados por sanos, mejor que cada modelo solo (datos/evaluaciones/sensibilidad_superior_y_combinado.json).
// Los umbrales se eligieron con el conjunto de validación (recall 86,1 %).
export const COMBINED_THRESHOLDS = { inferior: 0.1, superior: 0.7 };

/** Promedio de los modelos disponibles y su clase; null si no hay al menos dos resultados. */
export function combineResults(results, thresholds = COMBINED_THRESHOLDS) {
  const ready = results.filter((r) => r.available && typeof r.probability === 'number');
  if (ready.length < 2) return null;
  const probability = Math.round((ready.reduce((s, r) => s + r.probability, 0) / ready.length) * 10000) / 10000;
  const cls = probability < thresholds.inferior ? 'sano' : probability >= thresholds.superior ? 'antracnosis' : 'revisar';
  return { probability, class: cls, thresholds: { ...thresholds } };
}
