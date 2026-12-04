import { Spinner, Text } from '../components/atoms';
import { Alert, Callout, Panel } from '../components/molecules';
import { CoffeeCycleRing, currentObjectiveId, CycleLegend, LogBook, ObjectiveList, PageHero, RequirementMatrix } from '../components/organisms';
import { TraceabilityLayout } from '../components/templates';
import { useSite } from '../context/SiteContext.jsx';
import { useAsync } from '../hooks/useAsync.js';
import { api } from '../lib/api.js';
import { formatDateTime } from '../lib/format.js';
import './TraceabilityPage.css';

/** Página = plantilla + datos reales de la API. */
export function TraceabilityPage() {
  const { settings: s } = useSite();
  const state = useAsync(() => api.get('/traceability'), []);
  const d = state.data;
  // Los objetivos rodean el anillo: dos a la izquierda, dos a la derecha y el resto debajo.
  const currentId = d && currentObjectiveId(d.objectives);

  return (
    <TraceabilityLayout
      hero={<PageHero image="/img/encabezados/trazabilidad.jpg" label="Trazabilidad" title={s.traz_title} description={s.traz_desc} />}
      ring={
        d && (
          <>
            <CoffeeCycleRing total={d.total} objectives={d.objectives} />
            {d.updated_at && (
              <Text size="sm" className="traz-page__updated">
                Última actualización: {formatDateTime(d.updated_at)}
              </Text>
            )}
          </>
        )
      }
      general={d && s.traz_general && <Callout label="Objetivo general">{s.traz_general}</Callout>}
      left={d && <Panel title="Objetivos específicos"><ObjectiveList objectives={d.objectives.slice(0, 2)} currentId={currentId} /></Panel>}
      right={d && <Panel title="Objetivos específicos"><ObjectiveList objectives={d.objectives.slice(2, 4)} currentId={currentId} /></Panel>}
      bottom={d && d.objectives.length > 4 && <Panel title="Objetivo específico"><ObjectiveList objectives={d.objectives.slice(4)} currentId={currentId} /></Panel>}
      log={d && <LogBook log={d.log} />}
      matrix={
        d?.requirements?.length > 0 && (
          <Panel title="Matriz de trazabilidad de requisitos">
            <RequirementMatrix requirements={d.requirements} />
          </Panel>
        )
      }
      legend={d && <CycleLegend />}
    >
      {state.loading && !d && (
        <div className="traz-page__loading">
          <Spinner size={24} />
        </div>
      )}
      {state.error && <Alert tone="error">No se pudo cargar el avance del proyecto.</Alert>}
    </TraceabilityLayout>
  );
}
