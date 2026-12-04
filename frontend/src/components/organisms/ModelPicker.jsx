import { ModelOption } from '../molecules';
import './ModelPicker.css';

export const COMPARE = 'ambos';

/**
 * Selector de la modalidad de análisis. Muestra solo las que el perfil tiene habilitadas (`allowed`; sin lista, todas).
 * «Ambos modelos» promedia los dos y es la recomendada: es la que detecta más frutos enfermos.
 */
export function ModelPicker({ models, allowed, value, onChange, legend = 'Modelo de análisis' }) {
  const can = (id) => !allowed || allowed.includes(id);
  const pending = (m) => (m.available ? null : 'Aún no entrenado');
  return (
    <fieldset className="model-picker">
      <legend className="model-picker__legend">{legend}</legend>
      {can(COMPARE) && (
        <ModelOption
          name="model"
          value={COMPARE}
          checked={value === COMPARE}
          onChange={onChange}
          title="Ambos modelos (promedio)"
          description="Analiza la foto con los dos modelos y da su promedio: el resultado que detecta más frutos enfermos"
          badge="Recomendado"
          icon="columns"
          note={models.some((m) => !m.available) ? 'Requiere los dos modelos entrenados' : undefined}
        />
      )}
      {models.filter((m) => can(m.id)).map((m) => (
        <ModelOption
          key={m.id}
          name="model"
          value={m.id}
          checked={value === m.id}
          onChange={onChange}
          title={m.name}
          description={m.description}
          note={pending(m)}
        />
      ))}
    </fieldset>
  );
}
