// Escala de Usabilidad del Sistema (SUS), Anexo 4 del informe. Traducción del equipo con base en Brooke (1996).
export const SUS_ITEMS = [
  'Creo que me gustaría usar este sistema con frecuencia.',
  'Encontré el sistema innecesariamente complejo.',
  'Pensé que el sistema era fácil de usar.',
  'Creo que necesitaría el apoyo de un técnico para poder usar este sistema.',
  'Encontré que las funciones del sistema estaban bien integradas.',
  'Pensé que había demasiada inconsistencia en el sistema.',
  'Imagino que la mayoría de las personas aprendería a usar este sistema muy rápido.',
  'Encontré el sistema muy difícil de usar.',
  'Me sentí muy seguro al usar el sistema.',
  'Necesité aprender muchas cosas antes de poder usar el sistema.',
];

/** Ítems impares: respuesta − 1; pares: 5 − respuesta; la suma × 2,5 da un puntaje de 0 a 100. */
export function susScore(answers) {
  const sum = answers.reduce((acc, r, i) => acc + (i % 2 === 0 ? r - 1 : 5 - r), 0);
  return sum * 2.5;
}

/** Interpretación del puntaje (Bangor, Kortum y Miller, 2009); 68 es el valor de referencia. */
export function susGrade(score) {
  if (score >= 85) return 'Excelente';
  if (score >= 73) return 'Buena';
  if (score >= 68) return 'Aceptable (sobre el promedio)';
  if (score >= 51) return 'Regular (bajo el promedio)';
  return 'Deficiente';
}
