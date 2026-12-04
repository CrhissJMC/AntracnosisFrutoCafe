import { Link } from './Link.jsx';
import './Logo.css';

/** Dibujo del logo: un fruto (cereza) de café con lesiones de antracnosis. Es el mismo de public/favicon.svg. */
function FruitMark() {
  return (
    <svg width="26" height="26" viewBox="0 0 32 32" aria-hidden="true">
      {/* tallo y cáliz */}
      <path d="M16 8c0-2.4.5-4.2 2.2-5.3" fill="none" stroke="#3e6a22" strokeWidth="2.6" strokeLinecap="round" />
      <path d="M16 8c0-2.4.5-4.2 2.2-5.3" fill="none" stroke="#6a9a3a" strokeWidth="1.4" strokeLinecap="round" />
      {/* fruto */}
      <ellipse cx="16" cy="19" rx="10" ry="11.4" fill="#d32a2a" stroke="#8e1b1b" strokeWidth="1.2" />
      <ellipse cx="11.4" cy="14.2" rx="1.9" ry="3" transform="rotate(-22 11.4 14.2)" fill="#fff" opacity="0.4" />
      <path d="M10.4 9.4l2.8-1.1 1.4-1.7L16 7.8l1.4-1.2 1.4 1.7 2.8 1.1-2.9.7L16 11l-2.7-.9z" fill="#6a9a3a" stroke="#3e6a22" strokeWidth="0.7" strokeLinejoin="round" />
      {/* lesiones de antracnosis: manchas oscuras y hundidas */}
      <g fill="#5b3820" stroke="#3a2314" strokeWidth="0.5">
        <ellipse cx="20.6" cy="13.6" rx="1.8" ry="1.3" />
        <path d="M17.1 18c.3-1.9 2.5-2.7 3.9-1.8 1.4.9 1.1 2.8-.3 3.5-1.5.7-3.9.3-3.6-1.7z" />
        <path d="M19.2 23.4c.6-2.4 3.4-3.7 4.6-2.1.9 1.3-.2 4.3-2 5.3-1.8.9-3.2-.9-2.6-3.2z" />
        <ellipse cx="17.3" cy="22.4" rx="1.2" ry="1" />
        <circle cx="23.6" cy="16.9" r="0.8" />
      </g>
    </svg>
  );
}

/** Logo: un fruto de café con antracnosis y el nombre del sitio. */
export function Logo({ name = 'DiagnostiCafé', tone = 'brand', to = '/' }) {
  return (
    <Link to={to} className={`logo logo--${tone}`} aria-label={`${name}, ir al inicio`}>
      <FruitMark />
      <span>{name}</span>
    </Link>
  );
}
