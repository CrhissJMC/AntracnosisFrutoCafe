import { Icon, Link, Spinner } from '../atoms';
import { Alert, Callout, CombinedResult, EmptyState } from '../molecules';
import { healthClass, knowledgeClass } from '../../lib/diagnosis.js';
import { AnalysisDetails, useExpertView } from './AnalysisDetails.jsx';
import { DiagnosisResult } from './DiagnosisResult.jsx';
import { KnowledgeLinks } from './KnowledgeLinks.jsx';
import { ProductAdvice } from './ProductAdvice.jsx';
import './DiagnosisPanel.css';

/** Recuadro de resultado: estado vacío, cargando, aviso, un resultado o la comparación de ambos modelos. */
export function DiagnosisPanel({ status, error, response, photo, descriptions }) {
  // Hook antes de los retornos tempranos.
  const expert = useExpertView();
  if (status === 'loading') {
    return (
      <div className="dx-panel dx-panel--center">
        <Spinner size={28} label="Analizando el fruto" />
        <p>Analizando el fruto…</p>
      </div>
    );
  }
  if (status === 'error') {
    return (
      <div className="dx-panel">
        <Alert tone={error?.unavailable ? 'info' : 'error'}>{error?.message}</Alert>
        {error?.unavailable && (
          <p className="dx-panel__note">
            Cuando el equipo entrene los modelos y los copie en el servidor, este botón mostrará el diagnóstico aquí.
          </p>
        )}
      </div>
    );
  }
  if (status !== 'done' || !response) {
    return (
      <div className="dx-panel">
        <EmptyState icon="scan" title="El resultado aparecerá aquí">
          Toma o sube una foto del fruto y pulsa «Analizar fruto».
        </EmptyState>
      </div>
    );
  }

  const results = response.results;
  const ready = results.filter((r) => r.available);
  const agree = ready.length > 1 && ready.every((r) => r.class === ready[0].class);
  const combined = response.combinado;
  // Fichas y productos: según el resultado combinado al comparar; si no, según el modelo.
  const kbClass = combined ? combined.class : knowledgeClass(ready.map((r) => r.class));

  return (
    <div className="dx-panel">
      {combined && <CombinedResult probability={combined.probability} cls={combined.class} thresholds={combined.thresholds} agree={agree} />}
      {response.compared && ready.length > 1 && !combined && (
        <Callout label="Comparación de modelos">
          <span className="dx-panel__agree">
            <Icon name={agree ? 'check' : 'alert'} size={16} />
            {agree
              ? `Ambos modelos coinciden: ${healthClass(ready[0].class)?.label.toLowerCase()}.`
              : 'Los modelos no coinciden: conviene que el especialista revise este caso.'}
          </span>
        </Callout>
      )}
      <AnalysisDetails collapsed={Boolean(combined) && !expert}>
        <div className={response.compared ? 'dx-panel__compare' : undefined}>
          {results.map((r) => (
            <div key={r.model} className={response.compared ? 'dx-panel__col' : undefined}>
              <DiagnosisResult result={r} photo={photo} descriptions={descriptions} compact={response.compared} />
            </div>
          ))}
        </div>
      </AnalysisDetails>
      <ProductAdvice clase={kbClass} />
      <KnowledgeLinks clase={kbClass} />
      <p className="dx-panel__note">
        Herramienta de apoyo a la decisión: no reemplaza el diagnóstico de laboratorio. ¿Dudas? <Link to="/ayuda">Ayuda y preguntas frecuentes</Link>.
      </p>
    </div>
  );
}
