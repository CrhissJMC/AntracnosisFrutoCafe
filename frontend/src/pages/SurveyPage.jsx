import { useState } from 'react';
import { Button, Checkbox, Icon, Select, Text, Textarea } from '../components/atoms';
import { Alert, FormField } from '../components/molecules';
import { PageHero, Section } from '../components/organisms';
import { MainLayout } from '../components/templates';
import { useAsync } from '../hooks/useAsync.js';
import { useForm } from '../hooks/useForm.js';
import { api } from '../lib/api.js';
import './SurveyPage.css';

const EMPTY = { participante: '', respuestas: Array(10).fill(null), usoElSistema: false, comentario: '', website: '' };
const SCALE = [1, 2, 3, 4, 5];

/** Encuesta de usabilidad SUS (Anexo 4): diez afirmaciones de 1 a 5, después de usar el sistema. */
export function SurveyPage() {
  const questions = useAsync(() => api.get('/encuesta/preguntas').then((d) => d.preguntas), []);
  const [sent, setSent] = useState(false);
  const [missing, setMissing] = useState([]);
  const [localError, setLocalError] = useState('');
  const form = useForm(EMPTY, async (values) => {
    await api.post('/encuesta', values);
    setSent(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });

  const answer = (i, v) => {
    form.setValues((s) => ({ ...s, respuestas: s.respuestas.map((r, j) => (j === i ? v : r)) }));
    setMissing((m) => m.filter((n) => n !== i + 1));
  };

  const submit = (e) => {
    e.preventDefault();
    const v = form.values;
    const empty = v.respuestas.map((r, i) => (r ? null : i + 1)).filter(Boolean);
    setMissing(empty);
    let msg = '';
    if (!v.participante) msg = 'Indica si eres estudiante, docente u otro.';
    else if (empty.length) msg = `Falta responder ${empty.length === 1 ? 'la afirmación' : 'las afirmaciones'} ${empty.join(', ')}.`;
    else if (!v.usoElSistema) msg = 'Responde la encuesta después de usar el sistema (al menos un diagnóstico) y marca la casilla.';
    setLocalError(msg);
    if (!msg) form.handleSubmit();
  };

  const error = localError || form.formError;

  return (
    <MainLayout>
      <PageHero
        label="Encuesta de usabilidad"
        title="¿Qué tan fácil fue usar el sistema?"
        description="Diez afirmaciones de la Escala de Usabilidad del Sistema (SUS). Toma unos 3 minutos y es anónima: respóndela después de hacer al menos un diagnóstico."
      />
      <Section>
        {sent ? (
          <div className="survey survey--done">
            <Alert tone="success">¡Gracias! Tu respuesta quedó registrada y nos ayuda a validar el sistema.</Alert>
            <Button to="/" variant="secondary">
              Volver al inicio
            </Button>
          </div>
        ) : (
          <form className="survey" onSubmit={submit} noValidate>
            <FormField label="Eres…">
              <Select {...form.field('participante')} required>
                <option value="">Elige una opción</option>
                <option value="estudiante">Estudiante</option>
                <option value="docente">Docente</option>
                <option value="otro">Otro</option>
              </Select>
            </FormField>

            <p className="survey__scale-hint">
              Marca tu grado de acuerdo: <strong>1</strong> = totalmente en desacuerdo · <strong>5</strong> = totalmente de acuerdo.
            </p>

            <ol className="survey__list">
              {(questions.data ?? []).map((q, i) => (
                <li key={q} className={`survey__item ${missing.includes(i + 1) ? 'is-missing' : ''}`}>
                  <fieldset>
                    <legend>
                      <span className="survey__num">{i + 1}</span> {q}
                    </legend>
                    <div className="survey__options">
                      {SCALE.map((v) => (
                        <label key={v} className="survey__option">
                          <input
                            type="radio"
                            name={`sus-${i}`}
                            value={v}
                            checked={form.values.respuestas[i] === v}
                            onChange={() => answer(i, v)}
                          />
                          <span>{v}</span>
                        </label>
                      ))}
                    </div>
                    <div className="survey__ends" aria-hidden="true">
                      <span>En desacuerdo</span>
                      <span>De acuerdo</span>
                    </div>
                  </fieldset>
                </li>
              ))}
            </ol>
            {questions.error && <Alert tone="error">No se pudieron cargar las preguntas.</Alert>}

            <FormField label="Comentario (opcional)" hint="¿Qué mejorarías?">
              <Textarea {...form.field('comentario')} rows={3} maxLength={1000} />
            </FormField>
            <input {...form.field('website')} className="survey__trap" tabIndex={-1} autoComplete="off" aria-hidden="true" />
            <Checkbox label="Ya usé el sistema (hice al menos un diagnóstico)" {...form.field('usoElSistema', { type: 'checkbox' })} />
            <Text size="sm">No se pide tu nombre ni tu correo; si tienes la sesión iniciada, solo se registra tu cuenta.</Text>
            {error && <Alert tone="error">{error}</Alert>}
            <div>
              <Button type="submit" loading={form.submitting}>
                {!form.submitting && <Icon name="check" size={16} />} Enviar respuestas
              </Button>
            </div>
          </form>
        )}
      </Section>
    </MainLayout>
  );
}
