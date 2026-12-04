import { useEffect, useMemo, useRef, useState } from 'react';
import { Badge, Dot } from '../atoms';
import { EmptyState } from '../molecules';
import { formatDateTime } from '../../lib/format.js';
import { SECI, objectiveColor } from '../../lib/traceability.js';
import './LogBook.css';

const reducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/** Manchas de café distintas en cada hoja, pero siempre las mismas para la misma hoja. */
function stains(n) {
  const r = (k) => ((Math.sin(n * 12.9898 + k * 78.233) * 43758.5453) % 1 + 1) % 1;
  return {
    '--ring-x': `${62 + r(1) * 30}%`,
    '--ring-y': `${12 + r(2) * 60}%`,
    '--ring-size': `${44 + r(3) * 26}px`,
    '--blot-x': `${8 + r(4) * 40}%`,
    '--blot-y': `${55 + r(5) * 40}%`,
    '--blot-alpha': (0.08 + r(6) * 0.12).toFixed(2),
  };
}

/** Una hoja de la libreta: un registro de la bitácora. */
function Sheet({ entry, number, total }) {
  const isChange = entry.new_progress !== null;
  const up = isChange && entry.new_progress >= entry.previous_progress;
  const seci = entry.seci_phase ? SECI[entry.seci_phase] : null;
  return (
    <div className="logbook__sheet" style={stains(number)}>
      <div className="logbook__sheet-head">
        <span className="logbook__label">Registro N.º {number}</span>
        <time dateTime={entry.created_at}>{formatDateTime(entry.created_at)}</time>
      </div>
      <span className="logbook__stamp" aria-hidden="true">
        <small>Registrado</small>
        <b>{new Date(entry.created_at).toLocaleDateString('es-PE', { day: '2-digit', month: 'short', year: '2-digit' })}</b>
        <small>N.º {number}</small>
      </span>
      <p className="logbook__target">
        <Dot size={10} color={entry.objective_code ? objectiveColor(entry.objective_code) : 'var(--color-text-muted)'} />
        {entry.objective_code ? `Objetivo ${entry.objective_code}` : 'General'}
        {entry.objective_title && <span className="logbook__target-title">{entry.objective_title}</span>}
      </p>
      {isChange ? (
        <p className={`logbook__change ${up ? 'is-up' : 'is-down'}`}>
          Avance: {entry.previous_progress} % → {entry.new_progress} %
        </p>
      ) : (
        <p className="logbook__change is-note">Nota</p>
      )}
      {entry.note && <p className="logbook__note">{entry.note}</p>}
      <div className="logbook__sheet-foot">
        {seci && (
          <span title={seci.hint}>
            <Badge tone="success">{seci.label}</Badge>
          </span>
        )}
        {entry.author_name && <span className="logbook__author">{entry.author_name}</span>}
        <span className="logbook__folio">
          {number} / {total}
        </span>
      </div>
    </div>
  );
}

/**
 * Bitácora con forma de libro de campo del caficultor (tapa de cuero cosida al lomo): un registro por hoja, en orden cronológico.
 * Abre en el registro más reciente; se pasa de hoja con los botones, las flechas del teclado o deslizando.
 */
export function LogBook({ log }) {
  // La API los entrega del más reciente al más antiguo; la libreta se lee del primero al último.
  const pages = useMemo(() => [...log].sort((a, b) => new Date(a.created_at) - new Date(b.created_at)), [log]);
  const last = pages.length - 1;
  const [index, setIndex] = useState(last);
  const [turn, setTurn] = useState(null); // { from, dir, key }: hoja que se está pasando
  const touch = useRef(null);

  useEffect(() => setIndex(last), [last]);

  if (!pages.length) {
    return (
      <EmptyState icon="clock" title="Aún no hay registros">
        Cada cambio de avance aparecerá aquí.
      </EmptyState>
    );
  }

  const go = (to) => {
    const next = Math.max(0, Math.min(last, to));
    if (next === index) return;
    if (!reducedMotion()) setTurn({ from: index, dir: next > index ? 'next' : 'prev', key: Date.now() });
    setIndex(next);
  };

  // Hacia adelante, la hoja actual se levanta y deja ver la nueva; hacia atrás, la anterior vuelve encima.
  const under = turn?.dir === 'prev' ? turn.from : index;
  const over = turn ? (turn.dir === 'next' ? turn.from : index) : null;

  const onKey = (e) => {
    if (e.key === 'ArrowRight') go(index + 1);
    else if (e.key === 'ArrowLeft') go(index - 1);
    else if (e.key === 'Home') go(0);
    else if (e.key === 'End') go(last);
    else return;
    e.preventDefault();
  };

  return (
    <section className="logbook" aria-labelledby="logbook-title">
      <div className="logbook__intro">
        <h2 id="logbook-title" className="eyebrow tone--muted logbook__title">
          Bitácora de avance
        </h2>
        <p>
          {pages.length} registros, uno por hoja, del primero al más reciente. Pasa las hojas con las flechas o deslizando.
        </p>
      </div>

      <div
        className="logbook__book"
        tabIndex={0}
        role="group"
        aria-roledescription="libreta"
        aria-label={`Bitácora: hoja ${index + 1} de ${pages.length}`}
        onKeyDown={onKey}
        onTouchStart={(e) => (touch.current = e.touches[0].clientX)}
        onTouchEnd={(e) => {
          if (touch.current === null) return;
          const dx = e.changedTouches[0].clientX - touch.current;
          touch.current = null;
          if (Math.abs(dx) > 50) go(index + (dx < 0 ? 1 : -1));
        }}
      >
        <div className="logbook__spine" aria-hidden="true" />
        <div className="logbook__cover" aria-hidden="true">
          <svg className="logbook__bean" viewBox="0 0 24 32" width="18" height="24">
            <ellipse cx="12" cy="16" rx="10" ry="14" />
            <path d="M12 3c-4 5 4 9 0 13s4 9 0 13" />
          </svg>
          <span>Libro de campo</span>
          <svg className="logbook__bean" viewBox="0 0 24 32" width="18" height="24">
            <ellipse cx="12" cy="16" rx="10" ry="14" />
            <path d="M12 3c-4 5 4 9 0 13s4 9 0 13" />
          </svg>
        </div>
        <div className="logbook__pages">
          <div className="logbook__page" aria-live="polite">
            <Sheet entry={pages[under]} number={under + 1} total={pages.length} />
          </div>
          {over !== null && (
            <div
              key={turn.key}
              className={`logbook__page logbook__page--turn is-${turn.dir}`}
              aria-hidden="true"
              onAnimationEnd={() => setTurn(null)}
            >
              <Sheet entry={pages[over]} number={over + 1} total={pages.length} />
            </div>
          )}
        </div>
      </div>

      <nav className="logbook__nav" aria-label="Hojas de la bitácora">
        <button type="button" className="logbook__btn" onClick={() => go(0)} disabled={index === 0} aria-label="Primer registro">
          «
        </button>
        <button type="button" className="logbook__btn" onClick={() => go(index - 1)} disabled={index === 0}>
          ‹ Anterior
        </button>
        <label className="logbook__jump">
          <span className="logbook__sr">Ir a la hoja</span>
          <input type="range" min={1} max={pages.length} value={index + 1} onChange={(e) => go(Number(e.target.value) - 1)} />
          <span className="logbook__count">
            Hoja {index + 1} de {pages.length}
          </span>
        </label>
        <button type="button" className="logbook__btn" onClick={() => go(index + 1)} disabled={index === last}>
          Siguiente ›
        </button>
        <button type="button" className="logbook__btn" onClick={() => go(last)} disabled={index === last} aria-label="Registro más reciente">
          »
        </button>
      </nav>
    </section>
  );
}
