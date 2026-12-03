import { healthClass } from '../../lib/diagnosis.js';
import { HealthLight } from './HealthLight.jsx';
import './CombinedResult.css';

const pct = (p) => `${Math.round(Number(p) * 100)} %`;

/**
 * Resultado combinado de «Comparar ambos»: promedio de las probabilidades de los dos modelos con sus propios umbrales.
 * Es el resultado vigente de la captura mientras un especialista no la valide.
 */
export function CombinedResult({ probability, cls, thresholds, agree }) {
  const c = healthClass(cls);
  const [low, high] = Array.isArray(thresholds) ? thresholds : [thresholds?.inferior, thresholds?.superior];
  return (
    <section className="combined" style={{ '--combined-color': c?.color }} aria-label="Resultado combinado de los dos modelos">
      <p className="combined__label">Resultado combinado de los dos modelos</p>
      <HealthLight value={cls} />
      <p className="combined__class">{c?.label ?? cls}</p>
      <p className="combined__detail">
        Probabilidad media de antracnosis: <strong>{pct(probability)}</strong> · sano bajo {pct(low)}, antracnosis desde {pct(high)}.
      </p>
      {agree !== undefined && (
        <p className="combined__agree">
          {agree ? 'Los dos modelos coinciden.' : 'Los modelos no coinciden: se usa el promedio y se avisa al especialista para que revise el caso.'}
        </p>
      )}
    </section>
  );
}
