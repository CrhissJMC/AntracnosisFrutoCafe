import { useId, useRef, useState } from 'react';
import { Eyebrow, Heading, Icon } from '../atoms';
import { renderInline } from '../../lib/markdown.jsx';
import './Showcase.css';

/**
 * Sección «vitrina» (inspirada en el bloque Custom Work Solutions de la plantilla de referencia):
 * encabezado centrado con etiqueta, título con *palabra* de acento y subtítulo; pestañas opcionales;
 * y tarjetas con imagen (o cifra destacada), título con raya de acento, datos con icono y pie.
 *
 * tabs: [{ id, label, items }] — si hay una sola, no se muestran las pestañas.
 * renderCard(item, index): devuelve las props de <ShowcaseCard>.
 */
export function ShowcaseSection({ id, eyebrow, title, subtitle, tabs, renderCard, tone = 'default', min = 280, children }) {
  const uid = useId().replace(/:/g, '');
  const [active, setActive] = useState(tabs[0]?.id);
  const refs = useRef([]);
  const current = tabs.find((t) => t.id === active) ?? tabs[0];
  if (!current) return null;

  // Flechas izquierda/derecha para moverse entre pestañas (patrón ARIA de pestañas)
  const onKey = (e, i) => {
    const step = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
    if (!step) return;
    e.preventDefault();
    const next = (i + step + tabs.length) % tabs.length;
    setActive(tabs[next].id);
    refs.current[next]?.focus();
  };

  return (
    <section className={`showcase section--${tone}`} id={id} aria-labelledby={`${id}-title`}>
      <div className="container">
        <header className="showcase__head">
          {eyebrow && <Eyebrow>{eyebrow}</Eyebrow>}
          <Heading id={`${id}-title`} size="xl">
            {renderInline(title, `${id}-t`)}
          </Heading>
          {subtitle && <p className="showcase__subtitle">{subtitle}</p>}
        </header>

        {tabs.length > 1 && (
          <div className="showcase__tabs" role="tablist" aria-label={`${eyebrow || 'Opciones'}`}>
            {tabs.map((t, i) => (
              <button
                key={t.id}
                ref={(el) => (refs.current[i] = el)}
                type="button"
                role="tab"
                id={`${uid}-tab-${t.id}`}
                aria-selected={t.id === current.id}
                aria-controls={`${uid}-panel`}
                tabIndex={t.id === current.id ? 0 : -1}
                className="showcase__tab"
                onClick={(e) => {
                  setActive(t.id);
                  e.currentTarget.scrollIntoView({ block: 'nearest', inline: 'nearest' });
                }}
                onKeyDown={(e) => onKey(e, i)}
              >
                {t.label}
              </button>
            ))}
          </div>
        )}

        <div
          id={`${uid}-panel`}
          className="showcase__grid"
          style={{ '--showcase-min': `${min}px` }}
          role={tabs.length > 1 ? 'tabpanel' : undefined}
          aria-labelledby={tabs.length > 1 ? `${uid}-tab-${current.id}` : undefined}
        >
          {current.items.map((item, i) => (
            <ShowcaseCard key={item.id ?? i} {...renderCard(item, i)} />
          ))}
        </div>
        {children && <div className="showcase__extra">{children}</div>}
      </div>
    </section>
  );
}

/**
 * Tarjeta de la vitrina. media: { src, alt } para una foto, o { value, caption, color } para una cifra destacada.
 * meta: [{ icon, label, color }] · footer: { label, text } (p. ej., «Qué hacer»).
 */
export function ShowcaseCard({ media, title, tag, meta = [], text, rows = [], footer, highlight = false }) {
  return (
    <article className={`showcase-card ${highlight ? 'is-highlight' : ''}`}>
      {media?.src ? (
        <div className="showcase-card__media">
          <img src={media.src} alt={media.alt ?? ''} loading="lazy" />
        </div>
      ) : media?.value ? (
        <div className="showcase-card__figure" style={media.color ? { '--figure-color': media.color } : undefined}>
          <span className="showcase-card__value">{media.value}</span>
          {media.caption && <span className="showcase-card__caption">{media.caption}</span>}
          {media.note && <span className="showcase-card__note">{media.note}</span>}
        </div>
      ) : null}

      <h3 className="showcase-card__title">
        <span>{title}</span>
        {tag && <span className="showcase-card__tag">{tag}</span>}
      </h3>

      {meta.length > 0 && (
        <ul className="showcase-card__meta">
          {meta.map((m) => (
            <li key={m.label}>
              {m.color ? (
                <span className="showcase-card__dot" style={{ background: m.color }} aria-hidden="true" />
              ) : (
                <Icon name={m.icon} size={15} />
              )}
              {m.label}
            </li>
          ))}
        </ul>
      )}

      {text && <p className="showcase-card__text">{text}</p>}

      {rows.length > 0 && (
        <dl className="showcase-card__rows">
          {rows.map(([k, v]) => (
            <div key={k}>
              <dt>{k}</dt>
              <dd>{v}</dd>
            </div>
          ))}
        </dl>
      )}

      {footer && (
        <p className="showcase-card__footer">
          <span className="showcase-card__footer-label">{footer.label}</span> {footer.text}
        </p>
      )}
    </article>
  );
}
