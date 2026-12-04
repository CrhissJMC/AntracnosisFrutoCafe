import { useEffect, useState } from 'react';
import { Button, Icon } from '../atoms';
import { Alert } from '../molecules';
import { api } from '../../lib/api.js';
import './ModesCard.css';

// Modalidades de análisis que puede usar cada perfil. Se guardan en los ajustes modos_productor y
// modos_especialista (lista separada por comas; la primera es la que viene elegida). La API las exige.
export const MODE_OPTIONS = [
  { id: 'ambos', name: 'Ambos modelos (promedio)', hint: 'El más sensible: detecta el 90,7 % de los frutos enfermos' },
  { id: 'mobilenet_v2', name: 'MobileNetV2', hint: 'Más rápido: detecta el 87,9 %' },
  { id: 'efficientnet_b0', name: 'EfficientNet-B0', hint: 'Menos falsas alarmas, pero detecta el 82,2 %' },
];
const PROFILES = [
  { id: 'productor', label: 'Productor' },
  { id: 'especialista', label: 'Especialista' },
];
const parse = (v) => String(v ?? '').split(',').map((m) => m.trim()).filter((m) => MODE_OPTIONS.some((o) => o.id === m));

export function ModesCard() {
  const [state, setState] = useState(null); // { productor: { on: Set, def }, especialista: {...} }
  const [msg, setMsg] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api
      .get('/settings')
      .then(({ settings }) => {
        const read = (k, fallback) => {
          const list = parse(settings[k]);
          const l = list.length ? list : fallback;
          return { on: new Set(l), def: l[0] };
        };
        setState({ productor: read('modos_productor', ['ambos']), especialista: read('modos_especialista', ['ambos', 'mobilenet_v2', 'efficientnet_b0']) });
      })
      .catch((e) => setMsg({ tone: 'error', text: e.message }));
  }, []);

  if (!state) return null;

  const toggle = (p, id) =>
    setState((s) => {
      const on = new Set(s[p].on);
      if (on.has(id)) on.delete(id);
      else on.add(id);
      const def = on.has(s[p].def) ? s[p].def : MODE_OPTIONS.find((o) => on.has(o.id))?.id;
      return { ...s, [p]: { on, def } };
    });
  const setDefault = (p, id) => setState((s) => ({ ...s, [p]: { ...s[p], def: id } }));

  const invalid = PROFILES.find((p) => state[p.id].on.size === 0);
  const save = async () => {
    setMsg(null);
    setSaving(true);
    try {
      const value = (p) => [state[p].def, ...MODE_OPTIONS.map((o) => o.id).filter((id) => id !== state[p].def && state[p].on.has(id))].join(',');
      await api.put('/settings', { modos_productor: value('productor'), modos_especialista: value('especialista') });
      setMsg({ tone: 'success', text: 'Modalidades guardadas. Se aplican desde el próximo análisis.' });
    } catch (e) {
      setMsg({ tone: 'error', text: e.message });
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="mdl-card modes" aria-labelledby="modes-title">
      <div className="mdl-card__head">
        <h2 id="modes-title" className="mdl-card__title">
          Modalidades de análisis por perfil
        </h2>
      </div>
      <p className="modes__intro">
        Elige con qué modelos puede analizar cada perfil y cuál viene elegido. Si un perfil tiene una sola modalidad, no ve el selector: la foto se
        analiza directamente con ella. El administrador siempre puede usar todas.
      </p>
      <div className="mdl-table-wrap">
        <table className="modes__table">
          <thead>
            <tr>
              <th scope="col">Modalidad</th>
              {PROFILES.map((p) => (
                <th key={p.id} scope="col">
                  {p.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {MODE_OPTIONS.map((o) => (
              <tr key={o.id}>
                <th scope="row">
                  <strong>{o.name}</strong>
                  <span>{o.hint}</span>
                </th>
                {PROFILES.map((p) => {
                  const on = state[p.id].on.has(o.id);
                  return (
                    <td key={p.id} data-label={p.label}>
                      <label className="modes__check">
                        <input type="checkbox" checked={on} onChange={() => toggle(p.id, o.id)} aria-label={`${o.name} para ${p.label}`} />
                        Habilitada
                      </label>
                      <label className={`modes__default ${on ? '' : 'is-disabled'}`}>
                        <input
                          type="radio"
                          name={`def-${p.id}`}
                          checked={on && state[p.id].def === o.id}
                          disabled={!on}
                          onChange={() => setDefault(p.id, o.id)}
                          aria-label={`${o.name} viene elegida para ${p.label}`}
                        />
                        Viene elegida
                      </label>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {invalid && <Alert tone="warning">El perfil {invalid.label} necesita al menos una modalidad habilitada.</Alert>}
      {msg && <Alert tone={msg.tone}>{msg.text}</Alert>}
      <div>
        <Button onClick={save} loading={saving} disabled={Boolean(invalid)}>
          <Icon name="check" size={16} /> Guardar modalidades
        </Button>
      </div>
    </section>
  );
}
