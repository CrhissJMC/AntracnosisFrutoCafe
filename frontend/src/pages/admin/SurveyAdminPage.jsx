import { Badge } from '../../components/atoms';
import { Alert, Callout, ConfirmButton, StatCard } from '../../components/molecules';
import { DataTable } from '../../components/organisms';
import { AdminLayout } from '../../components/templates';
import { useAsync } from '../../hooks/useAsync.js';
import { api } from '../../lib/api.js';
import { formatDateTime } from '../../lib/format.js';

const fmt = (n, d = 1) => (n === null || n === undefined ? '—' : n.toLocaleString('es-PE', { minimumFractionDigits: d, maximumFractionDigits: d }));
const GROUPS = { estudiante: 'Estudiantes', docente: 'Docentes', otro: 'Otros' };

/** Resultados de la encuesta SUS: promedio, interpretación, promedio por afirmación y cada respuesta. */
export function SurveyAdminPage() {
  const { data, error, reload } = useAsync(() => api.get('/encuesta/resultados'), []);
  const r = data?.resumen;

  const remove = async (id) => {
    await api.del(`/encuesta/${id}`);
    reload();
  };

  const itemColumns = [
    { key: 'item', label: 'N.º', className: 'col-num' },
    { key: 'texto', label: 'Afirmación', className: 'col-wide' },
    { key: 'promedio', label: 'Promedio (1 a 5)', className: 'col-num', render: (i) => fmt(i.promedio, 2) },
  ];
  const answerColumns = [
    { key: 'created_at', label: 'Fecha', render: (a) => formatDateTime(a.created_at) },
    { key: 'participante', label: 'Participante', render: (a) => a.participante + (a.usuario ? ` · ${a.usuario}` : '') },
    { key: 'respuestas', label: 'Respuestas (1–10)', render: (a) => a.respuestas.join(' · ') },
    {
      key: 'puntaje',
      label: 'Puntaje',
      className: 'col-num',
      render: (a) => <Badge tone={a.puntaje >= 68 ? 'success' : 'brand'}>{fmt(a.puntaje)}</Badge>,
    },
    { key: 'comentario', label: 'Comentario', className: 'col-wide', render: (a) => <p className="cell-clamp">{a.comentario || '—'}</p> },
    {
      key: 'actions',
      label: 'Acciones',
      className: 'col-actions',
      render: (a) => (
        <ConfirmButton icon="trash" confirmText="¿Eliminar?" onConfirm={() => remove(a.id)} aria-label="Eliminar respuesta">
          <span className="visually-hidden">Eliminar</span>
        </ConfirmButton>
      ),
    },
  ];

  return (
    <AdminLayout
      title="Encuesta de usabilidad (SUS)"
      description="Respuestas de la página /encuesta. El puntaje de cada persona va de 0 a 100 (Brooke, 1996) y se compara con el valor de referencia de 68."
    >
      {error && <Alert tone="error">{error.message}</Alert>}
      {r && (
        <>
          <div className="admin-stats">
            <StatCard icon="users" label="Respuestas" value={r.n} hint={Object.entries(r.por_grupo).map(([g, v]) => `${GROUPS[g]}: ${v.n}`).join(' · ') || 'Aún no hay respuestas'} />
            <StatCard icon="chart" label="Puntaje SUS promedio" value={fmt(r.promedio)} hint={r.desviacion !== null ? `Desviación estándar ${fmt(r.desviacion)}` : undefined} />
            <StatCard icon="check" label="Interpretación" value={r.interpretacion ?? '—'} hint="Meta del proyecto: 68 o más" />
            <StatCard icon="layers" label="Puntajes de 68 o más" value={r.n ? `${r.sobre_68} de ${r.n}` : '—'} hint={r.n ? `Mínimo ${fmt(r.minimo)} · máximo ${fmt(r.maximo)}` : undefined} />
          </div>
          <Callout label="Cómo compartirla">
            Envía el enlace <strong>{window.location.origin}/encuesta</strong> a estudiantes y docentes después de que prueben el diagnóstico. Si
            alguien respondió solo para probar, elimina esa fila para que no cuente en el promedio.
          </Callout>
          <h2 className="admin-section-title">Promedio por afirmación</h2>
          <p className="cell-sub">En las afirmaciones impares (positivas) conviene un valor alto; en las pares (negativas), uno bajo.</p>
          <DataTable columns={itemColumns} rows={r.por_item.map((i) => ({ ...i, id: i.item }))} caption="Promedio por afirmación" empty="Sin datos" />
          <h2 className="admin-section-title">Respuestas</h2>
          <DataTable columns={answerColumns} rows={data.respuestas} caption="Respuestas de la encuesta SUS" empty="Aún no hay respuestas" />
        </>
      )}
    </AdminLayout>
  );
}
