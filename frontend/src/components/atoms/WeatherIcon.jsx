import { useId } from 'react';

/**
 * Ícono del clima según el código WMO de Open-Meteo (sol, luna, nubes, lluvia, tormenta…), con degradados suaves.
 * `night` dibuja la luna en lugar del sol cuando el cielo está despejado o parcialmente nublado.
 */
export const WEATHER = {
  0: 'Despejado',
  1: 'Mayormente despejado',
  2: 'Parcialmente nublado',
  3: 'Nublado',
  45: 'Niebla',
  48: 'Niebla',
  51: 'Llovizna ligera',
  53: 'Llovizna',
  55: 'Llovizna intensa',
  56: 'Llovizna helada',
  57: 'Llovizna helada',
  61: 'Lluvia ligera',
  63: 'Lluvia',
  65: 'Lluvia fuerte',
  66: 'Lluvia helada',
  67: 'Lluvia helada',
  71: 'Nieve ligera',
  73: 'Nieve',
  75: 'Nieve intensa',
  77: 'Granizo fino',
  80: 'Chubascos ligeros',
  81: 'Chubascos',
  82: 'Chubascos fuertes',
  85: 'Chubascos de nieve',
  86: 'Chubascos de nieve',
  95: 'Tormenta',
  96: 'Tormenta con granizo',
  99: 'Tormenta con granizo',
};
export const weatherLabel = (code) => WEATHER[code] ?? 'Sin dato';

function kindOf(code) {
  if (code === 0) return 'clear';
  if (code === 1 || code === 2) return 'partly';
  if (code === 3) return 'cloud';
  if (code === 45 || code === 48) return 'fog';
  if (code >= 51 && code <= 57) return 'drizzle';
  if ((code >= 61 && code <= 67) || (code >= 80 && code <= 82)) return 'rain';
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return 'snow';
  if (code >= 95) return 'storm';
  return 'cloud';
}

const CLOUD = 'M17 50h31a11 11 0 0 0 1.6-21.9A15 15 0 0 0 21 26.2 12 12 0 0 0 17 50z';

export function WeatherIcon({ code, night = false, size = 48, title }) {
  const id = useId().replace(/:/g, '');
  const kind = kindOf(code);
  const withSun = kind === 'clear' || kind === 'partly';
  const cloudOnly = kind !== 'clear';
  const small = kind !== 'clear'; // el sol o la luna se dibujan más pequeños detrás de la nube
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" role="img" aria-label={title ?? weatherLabel(code)}>
      <defs>
        <linearGradient id={`sun-${id}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#FFD54A" />
          <stop offset="1" stopColor="#F59E0B" />
        </linearGradient>
        <linearGradient id={`moon-${id}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#FFE08A" />
          <stop offset="1" stopColor="#F5A524" />
        </linearGradient>
        <linearGradient id={`cloud-${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#FFFFFF" />
          <stop offset="1" stopColor={kind === 'storm' || kind === 'rain' ? '#AFC6DB' : '#D6E4F0'} />
        </linearGradient>
      </defs>

      {withSun && !night && (
        <g transform={small ? 'translate(-6 -6) scale(0.82)' : undefined}>
          {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => (
            <rect key={a} x="30.5" y="4" width="3" height="8" rx="1.5" fill="#FBBF24" transform={`rotate(${a} 32 32)`} />
          ))}
          <circle cx="32" cy="32" r="13" fill={`url(#sun-${id})`} />
        </g>
      )}
      {withSun && night && (
        <g transform={small ? 'translate(-6 -6) scale(0.82)' : undefined}>
          <path d="M40 46a17 17 0 0 1-15-27 17 17 0 1 0 22 21 17 17 0 0 1-7 6z" fill={`url(#moon-${id})`} />
        </g>
      )}

      {cloudOnly && (
        <path d={CLOUD} transform={kind === 'clear' ? undefined : 'translate(1 -2)'} fill={`url(#cloud-${id})`} stroke="#C7D6E4" strokeWidth="1" />
      )}

      {(kind === 'rain' || kind === 'drizzle') &&
        [20, 30, 40].map((x, i) => (
          <path
            key={x}
            d={`M${x} ${52 + (i % 2) * 2}l-2 ${kind === 'rain' ? 7 : 4}`}
            stroke="#4A90E2"
            strokeWidth={kind === 'rain' ? 3 : 2.4}
            strokeLinecap="round"
          />
        ))}
      {kind === 'storm' && <path d="M33 46l-6 10h5l-3 8 9-12h-5l3-6z" fill="#F5A524" />}
      {kind === 'snow' && [22, 32, 42].map((x) => <circle key={x} cx={x} cy="57" r="2.4" fill="#9CC3E6" />)}
      {kind === 'fog' &&
        [53, 59].map((y) => <rect key={y} x="14" y={y} width="36" height="2.6" rx="1.3" fill="#B8C7D6" />)}
    </svg>
  );
}
