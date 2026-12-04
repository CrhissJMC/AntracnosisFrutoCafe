import { useCallback, useEffect, useState } from 'react';
import { Button, Icon, Spinner, WeatherIcon, weatherLabel } from '../atoms';
import { useAsync } from '../../hooks/useAsync.js';
import { api } from '../../lib/api.js';
import { RISK } from './ClimateRisk.jsx';
import './WeatherPanel.css';

// Clima y riesgo de antracnosis en Nuevo diagnóstico. Con permiso del usuario usa su ubicación (redondeada a unos
// 1 km en el navegador y en la API, sin guardarla); si no, la finca configurada en el panel.
const REMEMBER = 'dx-clima-ubicacion';
const round2 = (v) => Math.round(v * 100) / 100;
const n0 = (v) => (v === null || v === undefined ? '—' : Math.round(v));
const n1 = (v) => (v === null || v === undefined ? '—' : v.toLocaleString('es-PE', { maximumFractionDigits: 1 }));
const day = (iso, today, opts = { weekday: 'long' }) =>
  iso === today ? 'Hoy' : new Date(`${iso}T12:00:00`).toLocaleDateString('es-PE', opts).replace(/^\w/, (c) => c.toUpperCase());
const localTime = (iso) =>
  iso ? new Date(`${iso}:00`).toLocaleString('es-PE', { weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit', hour12: false }) : '';

const level = (v, steps) => steps.find(([max]) => v < max)?.[1] ?? steps[steps.length - 1][1];

const OPEN_KEY = 'dx-clima-abierto';
function readFlag(key) {
  try {
    return localStorage.getItem(key) === 'si';
  } catch {
    return false;
  }
}
function writeFlag(key, on) {
  try {
    if (on) localStorage.setItem(key, 'si');
    else localStorage.removeItem(key);
  } catch {
    // sin almacenamiento (ventana privada): solo no se recuerda
  }
}
const readRemember = () => readFlag(REMEMBER);
const writeRemember = (on) => writeFlag(REMEMBER, on);

// Texto del riesgo en la barra: deja claro si hay riesgo o no.
const RISK_SHORT = { alto: 'Hay riesgo alto', medio: 'Hay riesgo medio', bajo: 'Sin riesgo importante' };

export function WeatherPanel() {
  const [coords, setCoords] = useState(null);
  const [geo, setGeo] = useState('idle'); // idle | pidiendo | denegado | error | no-disponible
  const canLocate = typeof navigator !== 'undefined' && 'geolocation' in navigator;
  // La tarjeta empieza contraída como una barra; si el usuario la abre, se recuerda en ese navegador.
  const [open, setOpen] = useState(() => readFlag(OPEN_KEY));
  const toggle = () =>
    setOpen((o) => {
      writeFlag(OPEN_KEY, !o);
      return !o;
    });

  const locate = useCallback(() => {
    if (!canLocate) return setGeo('no-disponible');
    setGeo('pidiendo');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCoords({ lat: round2(pos.coords.latitude), lon: round2(pos.coords.longitude) });
        writeRemember(true);
        setGeo('idle');
      },
      (err) => setGeo(err.code === 1 ? 'denegado' : 'error'),
      { timeout: 12000, maximumAge: 10 * 60 * 1000 },
    );
  }, [canLocate]);

  // Si ya dio permiso antes, se usa su ubicación sin volver a preguntar.
  useEffect(() => {
    if (!canLocate || !readRemember() || !navigator.permissions?.query) return;
    navigator.permissions
      .query({ name: 'geolocation' })
      .then((p) => p.state === 'granted' && locate())
      .catch(() => {});
  }, [canLocate, locate]);

  const url = coords ? `/clima/ahora?lat=${coords.lat}&lon=${coords.lon}` : '/clima/ahora';
  const { data, loading, error } = useAsync(() => api.get(url), [url]);

  const showFarm = () => {
    setCoords(null);
    writeRemember(false);
  };

  if (loading && !data) {
    return (
      <section className="wx wx--state" aria-busy="true">
        <Spinner size={20} label="Cargando el clima" /> Cargando el clima…
      </section>
    );
  }
  if (error || !data) {
    return (
      <section className="wx wx--state">
        <Icon name="alert" size={18} /> {error?.message || 'No se pudo cargar el clima.'}
      </section>
    );
  }

  const { actual, riesgo, dias, hoy, umbrales: u } = data;
  const today = dias[0];
  const risk = riesgo.nivel ? RISK[riesgo.nivel] : null;
  const mine = data.origen === 'usuario';
  // En la barra: «Shipasbamba» arriba y «Bongará, Amazonas» abajo, para que el nombre no se corte.
  const cut = data.ubicacion.nombre.indexOf('(');
  const shortName = cut > 0 ? data.ubicacion.nombre.slice(0, cut).trim() : data.ubicacion.nombre;
  const region = cut > 0 ? data.ubicacion.nombre.slice(cut + 1).replace(/\)\s*$/, '').trim() : '';

  const highlights = [
    { icon: 'temp', label: 'Sensación térmica', value: `${n0(actual.sensacion)}°`, note: level(actual.sensacion - actual.temp, [[-2, 'Más fresca'], [2, 'Similar'], [Infinity, 'Más cálida']]) },
    { icon: 'cloud', label: 'Nubosidad', value: `${n0(actual.nubes)} %`, note: level(actual.nubes, [[25, 'Despejado'], [70, 'Parcial'], [Infinity, 'Nublado']]) },
    { icon: 'rain', label: 'Lluvia hoy', value: `${n1(today?.lluvia)} mm`, note: `Probabilidad ${n0(today?.prob_lluvia)} %` },
    { icon: 'drop', label: 'Humedad', value: `${n0(actual.hr)} %`, note: level(actual.hr, [[60, 'Normal'], [u.hr, 'Alta'], [Infinity, 'Muy alta: favorece hongos']]) },
    { icon: 'uv', label: 'Índice UV', value: n0(today?.uv), note: level(today?.uv ?? 0, [[3, 'Bajo'], [6, 'Moderado'], [8, 'Alto'], [Infinity, 'Muy alto']]) },
    { icon: 'wind', label: 'Viento', value: `${n0(actual.viento)} km/h`, note: level(actual.viento, [[12, 'Calma'], [30, 'Moderado'], [Infinity, 'Fuerte']]) },
  ];

  return (
    <section className={`wx ${open ? 'is-open' : ''}`} aria-label="Clima y riesgo de antracnosis">
      {/* Barra compacta: clima de hoy y lugar a la izquierda; riesgo y botón para desplegar a la derecha */}
      <div className="wx-bar">
        <button type="button" className="wx-bar__summary" onClick={toggle} aria-expanded={open} aria-controls="wx-detalle">
          <WeatherIcon code={actual.codigo} night={!actual.es_dia} size={40} />
          <span className="wx-bar__place" title={data.ubicacion.nombre}>
            <strong>{shortName}</strong>
            <span>
              {region ? `${region} · ` : ''}Hoy · {weatherLabel(actual.codigo)}
            </span>
          </span>
          <span className="wx-bar__temp">{n0(actual.temp)}°</span>
          <span className="wx-bar__facts">
            <span>
              {n0(today?.max)}° / {n0(today?.min)}°
            </span>
            <span>
              Humedad {n0(actual.hr)} %
            </span>
          </span>
        </button>
        <div className="wx-bar__actions">
          {!mine && canLocate && (
            <button type="button" className="wx-bar__locate" onClick={locate} disabled={geo === 'pidiendo'} title="Ver el clima y el riesgo donde estás">
              <Icon name="pin" size={16} />
              <span className="wx-bar__locate-text">{geo === 'pidiendo' ? 'Ubicando…' : 'Usar mi ubicación'}</span>
            </button>
          )}
          <span className="wx-bar__risk" style={{ '--risk-color': risk?.color ?? '#8a8f8b' }}>
            <span className="wx__risk-dot" aria-hidden="true" />
            {riesgo.nivel ? RISK_SHORT[riesgo.nivel] : 'Sin pronóstico'}
          </span>
          <button type="button" className="wx-bar__toggle" onClick={toggle} aria-expanded={open} aria-controls="wx-detalle" aria-label={open ? 'Ocultar el detalle del clima' : 'Ver el detalle del clima'}>
            <span className="wx-bar__toggle-text">{open ? 'Ocultar' : 'Ver detalle'}</span>
            <svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true" className="wx-bar__chev">
              <path d="M6 9l6 6 6-6" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
        </div>
      </div>
      {!open && (geo === 'denegado' || geo === 'error' || geo === 'no-disponible') && (
        <p className="wx-bar__msg" role="status">
          {geo === 'denegado'
            ? 'No diste permiso para usar tu ubicación: se muestra el clima de la finca.'
            : 'No se pudo obtener tu ubicación: se muestra el clima de la finca.'}
        </p>
      )}

      <div id="wx-detalle" className="wx__body" hidden={!open}>
      <div className="wx__top">
        <div className="wx__main">
          <div className="wx__now">
            <div className="wx__now-icon">
              <WeatherIcon code={actual.codigo} night={!actual.es_dia} size={112} />
            </div>
            <div className="wx__now-text">
              <p className="wx__place" id="wx-title">
                <Icon name="pin" size={16} /> {data.ubicacion.nombre}
              </p>
              <p className="wx__cond">{weatherLabel(actual.codigo)}</p>
              <p className="wx__time">{localTime(data.hora_local)}</p>
            </div>
            <div className="wx__temp">
              <span className="wx__deg">
                {n0(actual.temp)}
                <sup>°</sup>
              </span>
              <span className="wx__minmax">
                {n0(today?.max)}° / {n0(today?.min)}°
              </span>
            </div>
          </div>

          {risk && (
            <p className="wx__risk-pill" style={{ '--risk-color': risk.color }}>
              <span className="wx__risk-dot" aria-hidden="true" />
              {risk.label} de antracnosis {mine ? 'donde estás' : 'en la finca'}
            </p>
          )}

          <ul className="wx__next" aria-label="Próximos días">
            {dias.slice(1, 4).map((d) => (
              <li key={d.fecha} className="wx__mini">
                <div className="wx__mini-top">
                  <WeatherIcon code={d.codigo} size={44} />
                  <span className="wx__mini-temp">{n0(d.max)}°</span>
                </div>
                <span className="wx__mini-day">{day(d.fecha, hoy)}</span>
                <span className="wx__mini-cond">{weatherLabel(d.codigo)}</span>
              </li>
            ))}
          </ul>

          <div className="wx__locate">
            {mine ? (
              <button type="button" className="wx__link" onClick={showFarm}>
                Ver el clima de la finca
              </button>
            ) : (
              <>
                <span>¿Quieres saber si hay riesgo donde estás?</span>
                <Button size="sm" variant="secondary" onClick={locate} loading={geo === 'pidiendo'} disabled={!canLocate}>
                  <Icon name="pin" size={15} /> Usar mi ubicación
                </Button>
              </>
            )}
          </div>
          {geo === 'denegado' && (
            <p className="wx__geo-msg" role="status">
              No diste permiso para usar tu ubicación: se muestra el clima de la finca. Puedes activarlo en el candado de la barra de direcciones.
            </p>
          )}
          {(geo === 'error' || geo === 'no-disponible') && (
            <p className="wx__geo-msg" role="status">
              No se pudo obtener tu ubicación: se muestra el clima de la finca.
            </p>
          )}
        </div>

        <aside className="wx__risk" aria-label="Riesgo de antracnosis por el clima">
          <h3 className="wx__risk-title">Riesgo de antracnosis</h3>
          {risk ? (
            <p className="wx__risk-level" style={{ '--risk-color': risk.color }}>
              <span className="wx__risk-dot" aria-hidden="true" /> {risk.label}
              <span className="wx__risk-count">
                {riesgo.dias_favorables} de {riesgo.dias} días favorables
              </span>
            </p>
          ) : (
            <p className="wx__risk-level">Sin pronóstico suficiente</p>
          )}
          <p className="wx__risk-msg">{riesgo.mensaje}</p>
          <ul className="wx__days" aria-label="Pronóstico de 7 días">
            {dias.map((d) => (
              <li key={d.fecha} className={`wx__day ${d.favorable ? 'is-favorable' : ''}`}>
                <WeatherIcon code={d.codigo} size={36} />
                <span className="wx__day-text">
                  <strong>{day(d.fecha, hoy, { weekday: 'short', day: 'numeric' })}</strong>
                  <span>
                    {weatherLabel(d.codigo)} · {n1(d.lluvia)} mm · {n0(d.hr)} %
                  </span>
                </span>
                {d.favorable && <span className="wx__fav">Favorable</span>}
                <span className="wx__day-temp">{n0(d.max)}°</span>
              </li>
            ))}
          </ul>
        </aside>
      </div>

      <h3 className="wx__subtitle">Hoy en detalle</h3>
      <ul className="wx__highlights">
        {highlights.map((h) => (
          <li key={h.label} className="wx__hl">
            <span className={`wx__hl-icon wx__hl-icon--${h.icon}`} aria-hidden="true">
              <HighlightIcon kind={h.icon} />
            </span>
            <span className="wx__hl-text">
              <strong>{h.label}</strong>
              <span>{h.note}</span>
            </span>
            <span className="wx__hl-value">{h.value}</span>
          </li>
        ))}
      </ul>

      <p className="wx__note">
        Día favorable: temperatura media entre {u.temp_min} y {u.temp_max} °C con al menos {u.lluvia_mm} mm de lluvia o humedad de{' '}
        {u.hr} % o más. Datos estimados por Open-Meteo para {mine ? 'tu zona (ubicación aproximada, no se guarda)' : 'la finca'}, no medidos
        en la parcela.
      </p>
      </div>
    </section>
  );
}

/** Íconos de «Hoy en detalle» (termómetro, nube, lluvia, gota, sol UV y viento). */
function HighlightIcon({ kind }) {
  const common = { width: 34, height: 34, viewBox: '0 0 32 32', fill: 'none', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round' };
  switch (kind) {
    case 'temp':
      return (
        <svg {...common} stroke="#C94A22">
          <path d="M13 18V7a3 3 0 0 1 6 0v11a6 6 0 1 1-6 0z" />
          <circle cx="16" cy="22.5" r="2.5" fill="#E8622F" stroke="none" />
          <path d="M16 20V11" />
        </svg>
      );
    case 'cloud':
      return <WeatherIcon code={2} size={36} title="" />;
    case 'rain':
      return <WeatherIcon code={63} size={36} title="" />;
    case 'drop':
      return (
        <svg {...common} stroke="none">
          <path d="M16 4c4 6 8 10 8 15a8 8 0 0 1-16 0c0-5 4-9 8-15z" fill="#4A90E2" />
          <path d="M12.5 19.5a3.5 3.5 0 0 0 3.5 3.5" stroke="#fff" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case 'uv':
      return <WeatherIcon code={0} size={36} title="" />;
    case 'wind':
    default:
      return (
        <svg {...common} stroke="#5B8DB8">
          <path d="M4 12h15a4 4 0 1 0-4-4" />
          <path d="M4 18h21a4 4 0 1 1-4 4" />
          <path d="M4 24h9" />
        </svg>
      );
  }
}
