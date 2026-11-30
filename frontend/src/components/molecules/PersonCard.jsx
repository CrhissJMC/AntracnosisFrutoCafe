import { Icon } from '../atoms';
import { initials } from '../../lib/format.js';
import './PersonCard.css';

/**
 * Tarjeta de persona (inspirada en la tarjeta de perfil de referencia): foto grande con esquinas muy redondeadas,
 * nombre con insignia de verificado, una frase, cifras con icono y una acción en forma de píldora.
 * variant: 'stacked' (foto arriba y texto debajo) | 'overlay' (la foto llena la tarjeta y el texto va encima).
 * Sin foto, se muestran las iniciales sobre un degradado cálido.
 */
export function PersonCard({ photo, name, verified = false, verifiedLabel = 'Especialista verificado', subtitle, text, stats = [], action, variant = 'stacked', children }) {
  return (
    <article className={`person-card person-card--${variant}`}>
      <div className="person-card__media">
        {photo ? (
          <img src={photo} alt={`Foto de ${name}`} />
        ) : (
          <span className="person-card__initials" aria-hidden="true">
            {initials(name)}
          </span>
        )}
      </div>
      <div className="person-card__body">
        <h3 className="person-card__name">
          <span>{name}</span>
          {verified && (
            <span className="person-card__badge" title={verifiedLabel}>
              <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
                <path d="M12 1.8l2.4 1.8 3-.2.9 2.9 2.5 1.7-.9 2.9.9 2.9-2.5 1.7-.9 2.9-3-.2L12 20.2l-2.4-1.8-3 .2-.9-2.9-2.5-1.7.9-2.9-.9-2.9 2.5-1.7.9-2.9 3 .2z" fill="currentColor" />
                <path d="M8 12.2l2.6 2.6L16.2 9" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              <span className="visually-hidden">{verifiedLabel}</span>
            </span>
          )}
        </h3>
        {subtitle && <p className="person-card__subtitle">{subtitle}</p>}
        {text && <p className="person-card__text">{text}</p>}
        {children}
        {(stats.length > 0 || action) && (
          <div className="person-card__footer">
            {stats.length > 0 && (
              <ul className="person-card__stats">
                {stats.map((s) => (
                  <li key={s.label} title={s.label}>
                    <Icon name={s.icon} size={16} />
                    <strong>{s.value}</strong>
                    <span className="visually-hidden"> {s.label}</span>
                  </li>
                ))}
              </ul>
            )}
            {action && <div className="person-card__action">{action}</div>}
          </div>
        )}
      </div>
    </article>
  );
}
