import { useState } from 'react';
import { Button, Icon, Textarea } from '../../components/atoms';
import { Alert, EmptyState, PersonCard } from '../../components/molecules';
import { AdminLayout } from '../../components/templates';
import { useAsync } from '../../hooks/useAsync.js';
import { api } from '../../lib/api.js';
import { formatDate } from '../../lib/format.js';
import './SpecialistsAdminPage.css';

const FILTERS = [
  { id: 'pendiente', label: 'Pendientes' },
  { id: 'aprobada', label: 'Aprobadas' },
  { id: 'rechazada', label: 'Rechazadas' },
  { id: 'retirada', label: 'Retiradas' },
];
const years = (n) => `${n} ${n === 1 ? 'año' : 'años'}`;

/**
 * Especialistas: postulaciones de personas que quieren ayudar a validar los resultados del modelo
 * y la lista de especialistas activos con cuántos casos validó cada uno.
 */
export function SpecialistsAdminPage() {
  const [estado, setEstado] = useState('pendiente');
  const { data, error, loading, reload } = useAsync(() => api.get(`/admin/postulaciones?estado=${estado}`), [estado]);
  const conteo = data?.conteo ?? {};

  return (
    <AdminLayout
      title="Especialistas"
      description="Revisa a quienes postulan para validar los resultados del modelo. Al aprobar, la persona pasa al perfil de especialista y recibe un aviso."
    >
      {error && <Alert tone="error">{error.message}</Alert>}

      <section className="sx-section" aria-labelledby="sx-post-title">
        <div className="sx-head">
          <h2 id="sx-post-title" className="admin-section-title">
            Postulaciones
          </h2>
          <div className="vx-filters" role="group" aria-label="Estado">
            {FILTERS.map((f) => (
              <button
                key={f.id}
                type="button"
                className={`vx-filter ${estado === f.id ? 'is-active' : ''}`}
                aria-pressed={estado === f.id}
                onClick={() => setEstado(f.id)}
              >
                {f.label} <span className="sx-count">{conteo[f.id] ?? 0}</span>
              </button>
            ))}
          </div>
        </div>

        {data && data.postulaciones.length === 0 ? (
          <EmptyState icon="users" title={estado === 'pendiente' ? 'No hay postulaciones pendientes' : 'Nada por aquí'}>
            {estado === 'pendiente'
              ? 'Cuando alguien postule desde su perfil, aparecerá aquí y te llegará un aviso en la campana.'
              : 'No hay postulaciones con este estado.'}
          </EmptyState>
        ) : (
          <div className="sx-grid" aria-busy={loading || undefined}>
            {data?.postulaciones.map((p) => (
              <ApplicationCard key={p.id} p={p} onDone={reload} />
            ))}
          </div>
        )}
      </section>

      <section className="sx-section" aria-labelledby="sx-active-title">
        <h2 id="sx-active-title" className="admin-section-title">
          Especialistas activos ({data?.especialistas.length ?? 0})
        </h2>
        {data && data.especialistas.length === 0 ? (
          <EmptyState icon="user" title="Todavía no hay especialistas">
            Mientras tanto, los casos dudosos llegan al administrador. Aprueba una postulación o asigna el perfil en Usuarios.
          </EmptyState>
        ) : (
          <div className="sx-grid sx-grid--active">
            {data?.especialistas.map((e) => (
              <PersonCard
                key={e.id}
                photo={e.foto}
                name={e.name}
                verified
                subtitle={[e.profesion, e.ubicacion].filter(Boolean).join(' · ') || 'Especialista'}
                text={e.ultima_validacion ? `Última validación: ${formatDate(e.ultima_validacion)}` : 'Aún no valida casos.'}
                stats={[{ icon: 'check', value: e.validaciones, label: 'validaciones' }]}
                action={
                  <Button variant="secondary" size="sm" to={`mailto:${e.email}`}>
                    <Icon name="mail" size={15} /> Escribir
                  </Button>
                }
              />
            ))}
          </div>
        )}
      </section>
    </AdminLayout>
  );
}

/** Una postulación: datos de la persona y, si está pendiente, aprobar o rechazar (con motivo). */
function ApplicationCard({ p, onDone }) {
  const [mode, setMode] = useState(null); // null | 'rechazar'
  const [respuesta, setRespuesta] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  const decide = async (decision) => {
    setBusy(true);
    setErr('');
    try {
      await api.patch(`/admin/postulaciones/${p.id}`, { decision, respuesta });
      await onDone();
    } catch (e) {
      setErr(e.fields?.respuesta || e.message);
    } finally {
      setBusy(false);
    }
  };

  const pending = p.estado === 'pendiente';
  return (
    <PersonCard
      photo={p.foto}
      name={p.name}
      verified={p.perfil === 'especialista'}
      subtitle={[p.profesion, p.institucion].filter(Boolean).join(' · ')}
      stats={[
        { icon: 'clock', value: years(p.experiencia_anios), label: 'de experiencia' },
        { icon: 'camera', value: p.capturas, label: 'capturas en el sistema' },
      ]}
      action={
        pending && mode === null ? (
          <Button onClick={() => decide('aprobada')} loading={busy}>
            Aprobar <Icon name="check" size={16} />
          </Button>
        ) : null
      }
    >
      <dl className="sx-details">
        {p.especialidad && (
          <div>
            <dt>Especialidad</dt>
            <dd>{p.especialidad}</dd>
          </div>
        )}
        {p.ubicacion && (
          <div>
            <dt>Lugar</dt>
            <dd>{p.ubicacion}</dd>
          </div>
        )}
        <div>
          <dt>Contacto</dt>
          <dd>
            <a href={`mailto:${p.email}`}>{p.email}</a>
          </dd>
        </div>
        {p.enlace && (
          <div>
            <dt>CV o perfil</dt>
            <dd>
              <a href={p.enlace} target="_blank" rel="noopener noreferrer nofollow">
                Abrir enlace ↗
              </a>
            </dd>
          </div>
        )}
        <div>
          <dt>Postuló</dt>
          <dd>{formatDate(p.created_at)}</dd>
        </div>
      </dl>
      <blockquote className="sx-quote">{p.motivacion}</blockquote>

      {!pending && (
        <p className={`sx-result sx-result--${p.estado}`}>
          <strong>{p.estado[0].toUpperCase() + p.estado.slice(1)}</strong>
          {p.revisada_en && ` el ${formatDate(p.revisada_en)}`}
          {p.revisor && ` por ${p.revisor}`}
          {p.respuesta && <span className="sx-result-reply">«{p.respuesta}»</span>}
        </p>
      )}

      {pending && mode === null && (
        <button type="button" className="sx-reject-link" onClick={() => setMode('rechazar')}>
          Rechazar…
        </button>
      )}
      {pending && mode === 'rechazar' && (
        <div className="sx-reject">
          <label htmlFor={`resp-${p.id}`}>Motivo (lo verá la persona)</label>
          <Textarea id={`resp-${p.id}`} rows={3} maxLength={500} value={respuesta} onChange={(e) => setRespuesta(e.target.value)} />
          <div className="sx-reject__actions">
            <Button variant="danger" size="sm" onClick={() => decide('rechazada')} loading={busy}>
              Rechazar postulación
            </Button>
            <Button variant="ghost" size="sm" onClick={() => setMode(null)}>
              Cancelar
            </Button>
          </div>
        </div>
      )}
      {err && (
        <p className="sx-error" role="alert">
          {err}
        </p>
      )}
    </PersonCard>
  );
}
