import { Link } from './Link.jsx';
import './Logo.css';

/** Logo: un grano de café (en color de acento) y el nombre del sitio. */
export function Logo({ name = 'DiagnostiCafé', tone = 'brand', to = '/' }) {
  return (
    <Link to={to} className={`logo logo--${tone}`} aria-label={`${name}, ir al inicio`}>
      <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true">
        <ellipse cx="12" cy="12" rx="7" ry="9.6" transform="rotate(35 12 12)" fill="currentColor" />
        <path d="M8.2 18.6c2.6-1.9 1.4-4.6 3-6.9s4.6-2.3 4.8-6" fill="none" stroke="var(--logo-cut, #fff)" strokeWidth="1.6" strokeLinecap="round" />
      </svg>
      <span>{name}</span>
    </Link>
  );
}
