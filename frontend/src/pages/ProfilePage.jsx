import { useEffect, useRef, useState } from 'react';
import { Button, Checkbox, Icon, Input, Link, Spinner, Textarea } from '../components/atoms';
import { Alert, FormField, Panel, PersonCard } from '../components/molecules';
import { PageHero, Section } from '../components/organisms';
import { MainLayout } from '../components/templates';
import { useAuth } from '../context/AuthContext.jsx';
import { useForm } from '../hooks/useForm.js';
import { api } from '../lib/api.js';
import { ACCEPTED_TYPES, MAX_FILE_BYTES } from '../lib/diagnosis.js';
import { formatDate } from '../lib/format.js';
import { profileLabel } from '../lib/modulo.js';
import { useRouter } from '../lib/router.jsx';
import './ProfilePage.css';

/** Recorta la foto al centro en un cuadrado de 400 px y la vuelve a codificar (sin metadatos, ~40 KB). */
async function squarePhoto(file) {
  if (!ACCEPTED_TYPES.includes(file.type)) throw new Error('Usa una foto JPG o PNG.');
  if (file.size > MAX_FILE_BYTES) throw new Error('La foto supera los 8 MB.');
  const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' });
  const side = Math.min(bmp.width, bmp.height);
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 400;
  canvas.getContext('2d').drawImage(bmp, (bmp.width - side) / 2, (bmp.height - side) / 2, side, side, 0, 0, 400, 400);
  bmp.close?.();
  return canvas.toDataURL('image/jpeg', 0.85);
}

const STATUS = {
  pendiente: { tone: 'info', text: 'En revisión: el administrador te responderá aquí y en la campana de avisos.' },
  aprobada: { tone: 'success', text: '¡Aprobada! Ya tienes el perfil de especialista.' },
  rechazada: { tone: 'warning', text: 'No fue aprobada esta vez. Puedes volver a postular con más detalles.' },
  retirada: { tone: 'info', text: 'Retiraste tu postulación. Puedes volver a postular cuando quieras.' },
};

export function ProfilePage() {
  const { user, ready, setUser } = useAuth();
  const { navigate } = useRouter();
  const [data, setData] = useState(null);
  const [loadError, setLoadError] = useState('');

  const load = () =>
    api
      .get('/cuenta')
      .then((d) => {
        setData(d);
        setUser((u) => (u ? { ...u, name: d.perfil.name, email: d.perfil.email, perfil: d.perfil.perfil, foto: d.perfil.foto } : u));
      })
      .catch((e) => setLoadError(e.message));

  useEffect(() => {
    if (ready && !user) navigate('/login?next=/perfil');
    else if (user && !data) load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, user]);

  // Llega desde un aviso o un enlace con #especialista
  useEffect(() => {
    if (data && window.location.hash) document.getElementById(window.location.hash.slice(1))?.scrollIntoView();
  }, [data]);

  if (!user || (!data && !loadError)) {
    return (
      <MainLayout>
        <div className="profile-loading">
          <Spinner size={28} label="Cargando tu perfil" />
        </div>
      </MainLayout>
    );
  }
  if (loadError) {
    return (
      <MainLayout>
        <Section>
          <Alert tone="error">{loadError}</Alert>
        </Section>
      </MainLayout>
    );
  }

  const { perfil, actividad, postulacion } = data;
  const update = (p) => {
    setData((d) => ({ ...d, perfil: p }));
    setUser((u) => ({ ...u, name: p.name, email: p.email, perfil: p.perfil, foto: p.foto }));
  };
  const isExpert = perfil.perfil === 'especialista';

  return (
    <MainLayout>
      <PageHero label="Mi perfil" title={`Hola, ${perfil.name.split(' ')[0]}`} description="Tus datos, tu actividad en DiagnostiCafé y la opción de ayudar como especialista." />
      <Section>
        <div className="profile">
          <aside className="profile__aside">
            <ProfileCard perfil={perfil} actividad={actividad} onChange={update} />
            <dl className="profile__facts">
              <div>
                <dt>Perfil</dt>
                <dd>{perfil.role === 'admin' ? `Administrador · ${profileLabel(perfil.perfil)}` : profileLabel(perfil.perfil)}</dd>
              </div>
              <div>
                <dt>Miembro desde</dt>
                <dd>{formatDate(perfil.created_at)}</dd>
              </div>
              <div>
                <dt>Capturas validadas</dt>
                <dd>
                  {actividad.capturas_validadas} de {actividad.capturas}
                </dd>
              </div>
            </dl>
          </aside>

          <div className="profile__main">
            <DataForm perfil={perfil} onSaved={update} />
            <PasswordForm />
            <ExpertSection isExpert={isExpert} postulacion={postulacion} onChange={load} />
            <DeleteAccount isAdmin={perfil.role === 'admin'} capturas={actividad.capturas} />
          </div>
        </div>
      </Section>
    </MainLayout>
  );
}

/** Tarjeta superpuesta con la foto, el nombre, la presentación y la actividad; permite cambiar la foto. */
function ProfileCard({ perfil, actividad, onChange }) {
  const fileRef = useRef(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const pick = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setBusy(true);
    setError('');
    try {
      const { perfil: p } = await api.put('/cuenta/foto', { imagen: await squarePhoto(file) });
      onChange(p);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };
  const removePhoto = async () => {
    setBusy(true);
    try {
      const { perfil: p } = await api.put('/cuenta/foto', { imagen: null });
      onChange(p);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const isExpert = perfil.perfil === 'especialista';
  return (
    <div className="profile__card">
      <PersonCard
        variant="overlay"
        photo={perfil.foto}
        name={perfil.name}
        verified={isExpert}
        subtitle={[isExpert ? 'Especialista' : 'Productor', perfil.ubicacion].filter(Boolean).join(' · ')}
        text={perfil.bio || 'Aún no escribes tu presentación. Agrégala en «Mis datos».'}
        stats={[
          { icon: 'camera', value: actividad.capturas, label: 'capturas' },
          isExpert
            ? { icon: 'check', value: actividad.validaciones, label: 'validaciones' }
            : { icon: 'chat', value: actividad.comentarios, label: 'comentarios' },
        ]}
        action={
          <Button variant="secondary" onClick={() => fileRef.current?.click()} loading={busy}>
            {perfil.foto ? 'Cambiar foto' : 'Subir foto'} <Icon name="plus" size={16} />
          </Button>
        }
      />
      <input ref={fileRef} type="file" accept="image/jpeg,image/png" onChange={pick} hidden />
      {perfil.foto && (
        <button type="button" className="profile__link" onClick={removePhoto} disabled={busy}>
          Quitar foto
        </button>
      )}
      {error && (
        <p className="profile__error" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

function DataForm({ perfil, onSaved }) {
  const [saved, setSaved] = useState(false);
  const { field, errors, formError, submitting, handleSubmit, values } = useForm(
    { name: perfil.name, email: perfil.email, ubicacion: perfil.ubicacion, bio: perfil.bio },
    async (v) => {
      const { perfil: p } = await api.patch('/cuenta', v);
      onSaved(p);
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    },
  );
  return (
    <Panel title="Mis datos" className="profile__panel">
      <form className="profile__form" onSubmit={handleSubmit} noValidate>
        {formError && <Alert tone="error">{formError}</Alert>}
        <div className="profile__row">
          <FormField label="Nombre" error={errors.name}>
            <Input {...field('name')} autoComplete="name" maxLength={100} required />
          </FormField>
          <FormField label="Correo" error={errors.email}>
            <Input {...field('email')} type="email" autoComplete="email" maxLength={160} required />
          </FormField>
        </div>
        <FormField label="Lugar" optional hint="Distrito, finca o institución (p. ej., Shipasbamba, Bongará)." error={errors.ubicacion}>
          <Input {...field('ubicacion')} maxLength={120} />
        </FormField>
        <FormField label="Presentación" optional hint={`${(values.bio ?? '').length} de 280 caracteres`} error={errors.bio}>
          <Textarea {...field('bio')} rows={3} maxLength={280} placeholder="Cuéntale a la comunidad quién eres." />
        </FormField>
        <div className="profile__actions">
          <Button type="submit" loading={submitting}>
            Guardar cambios
          </Button>
          {saved && (
            <span className="profile__ok" role="status">
              <Icon name="check" size={16} /> Guardado
            </span>
          )}
        </div>
      </form>
    </Panel>
  );
}

function PasswordForm() {
  const [done, setDone] = useState(false);
  const { field, errors, formError, setFormError, submitting, handleSubmit, setValues } = useForm(
    { actual: '', nueva: '', repetir: '' },
    async (v) => {
      if (v.nueva !== v.repetir) return setFormError('Las contraseñas nuevas no coinciden.');
      await api.patch('/cuenta/clave', { actual: v.actual, nueva: v.nueva });
      setValues({ actual: '', nueva: '', repetir: '' });
      setDone(true);
    },
  );
  return (
    <Panel title="Contraseña" className="profile__panel">
      <form className="profile__form" onSubmit={handleSubmit} noValidate>
        {formError && <Alert tone="error">{formError}</Alert>}
        {done && <Alert tone="success">Contraseña actualizada.</Alert>}
        <FormField label="Contraseña actual" error={errors.actual}>
          <Input {...field('actual')} type="password" autoComplete="current-password" maxLength={72} />
        </FormField>
        <div className="profile__row">
          <FormField label="Nueva contraseña" hint="Mínimo 8 caracteres." error={errors.nueva}>
            <Input {...field('nueva')} type="password" autoComplete="new-password" maxLength={72} />
          </FormField>
          <FormField label="Repite la nueva contraseña">
            <Input {...field('repetir')} type="password" autoComplete="new-password" maxLength={72} />
          </FormField>
        </div>
        <div className="profile__actions">
          <Button type="submit" variant="outline" loading={submitting}>
            Cambiar contraseña
          </Button>
        </div>
      </form>
    </Panel>
  );
}

/** Postular como especialista: explicación, estado de la última postulación y formulario. */
function ExpertSection({ isExpert, postulacion, onChange }) {
  const [retiring, setRetiring] = useState(false);
  const pending = postulacion?.estado === 'pendiente';
  const canApply = !isExpert && !pending;

  const withdraw = async () => {
    setRetiring(true);
    try {
      await api.del('/cuenta/postulacion');
      await onChange();
    } finally {
      setRetiring(false);
    }
  };

  return (
    <section id="especialista" className="profile__expert">
      <div className="profile__expert-head">
        <p className="eyebrow tone--muted">Únete al equipo</p>
        <h2 className="heading heading--lg heading--serif">
          Ayuda como <em>especialista</em>
        </h2>
        <p className="profile__expert-intro">
          Los especialistas revisan las fotos en las que el modelo no está seguro, confirman si el fruto está sano o tiene antracnosis y
          publican fichas de manejo. Sus validaciones entrenan la siguiente versión del modelo. Buscamos ingenieros agrónomos, técnicos de
          campo y productores con experiencia en sanidad del café.
        </p>
      </div>

      {isExpert && (
        <Alert tone="success">
          Ya eres especialista. Revisa los casos pendientes en{' '}
          <Link className="profile__inline-link" to="/validacion">
            Validación
          </Link>
          .
        </Alert>
      )}

      {postulacion && !isExpert && (
        <div className={`profile__status profile__status--${postulacion.estado}`}>
          <p className="profile__status-title">
            Tu postulación del {formatDate(postulacion.created_at)}: <strong>{postulacion.estado}</strong>
          </p>
          <p>{STATUS[postulacion.estado]?.text}</p>
          {postulacion.respuesta && (
            <p className="profile__status-reply">
              <strong>Respuesta del administrador:</strong> {postulacion.respuesta}
            </p>
          )}
          {pending && (
            <Button variant="ghost" size="sm" onClick={withdraw} loading={retiring}>
              Retirar mi postulación
            </Button>
          )}
        </div>
      )}

      {canApply && <ApplicationForm previous={postulacion} onSent={onChange} />}
    </section>
  );
}

function ApplicationForm({ previous, onSent }) {
  const { field, errors, formError, submitting, handleSubmit, values } = useForm(
    {
      profesion: previous?.profesion ?? '',
      institucion: previous?.institucion ?? '',
      especialidad: previous?.especialidad ?? '',
      experiencia_anios: previous?.experiencia_anios ?? '',
      motivacion: '',
      enlace: previous?.enlace ?? '',
    },
    async (v) => {
      await api.post('/cuenta/postulacion', { ...v, experiencia_anios: v.experiencia_anios === '' ? -1 : Number(v.experiencia_anios) });
      await onSent();
    },
  );
  return (
    <form className="profile__form profile__apply" onSubmit={handleSubmit} noValidate>
      {formError && <Alert tone="error">{formError}</Alert>}
      <div className="profile__row">
        <FormField label="Profesión u ocupación" error={errors.profesion}>
          <Input {...field('profesion')} maxLength={120} placeholder="Ingeniero agrónomo, técnico de campo…" />
        </FormField>
        <FormField label="Años de experiencia con café" error={errors.experiencia_anios}>
          <Input {...field('experiencia_anios')} type="number" min={0} max={60} inputMode="numeric" />
        </FormField>
      </div>
      <div className="profile__row">
        <FormField label="Institución o cooperativa" optional error={errors.institucion}>
          <Input {...field('institucion')} maxLength={160} />
        </FormField>
        <FormField label="Especialidad" optional error={errors.especialidad}>
          <Input {...field('especialidad')} maxLength={160} placeholder="Fitopatología, manejo integrado…" />
        </FormField>
      </div>
      <FormField
        label="¿Por qué quieres ayudar?"
        hint={`Cuéntanos tu experiencia con la antracnosis u otras enfermedades del fruto. ${(values.motivacion ?? '').length} de 1000.`}
        error={errors.motivacion}
      >
        <Textarea {...field('motivacion')} rows={4} maxLength={1000} />
      </FormField>
      <FormField label="Enlace a tu CV o perfil profesional" optional hint="Debe empezar con https://" error={errors.enlace}>
        <Input {...field('enlace')} type="url" maxLength={300} placeholder="https://" />
      </FormField>
      <div className="profile__actions">
        <Button type="submit" loading={submitting}>
          Enviar postulación
        </Button>
        <span className="profile__hint">El administrador la revisa y te avisa en la campana.</span>
      </div>
    </form>
  );
}

/** Darse de baja: contraseña, la palabra ELIMINAR y, si quiere, borrar sus capturas sin validar. */
function DeleteAccount({ isAdmin, capturas }) {
  const { setUser } = useAuth();
  const { navigate } = useRouter();
  const [open, setOpen] = useState(false);
  const { field, errors, formError, submitting, handleSubmit, values } = useForm(
    { password: '', confirmacion: '', borrarCapturas: false },
    async (v) => {
      await api.post('/cuenta/baja', v);
      setUser(null);
      navigate('/?cuenta=eliminada');
    },
  );

  return (
    <Panel title="Darse de baja" className="profile__panel profile__danger">
      {isAdmin ? (
        <p className="profile__hint">
          Un administrador no puede darse de baja desde aquí: pide a otro administrador que te quite el rol primero.
        </p>
      ) : !open ? (
        <div className="profile__danger-intro">
          <p>
            Se borran tu cuenta, tus comentarios, tus avisos y tus postulaciones. Tus capturas quedan sin tu nombre (anónimas) para no
            perder el registro del cafetal, salvo que elijas borrarlas.
          </p>
          <Button variant="danger" onClick={() => setOpen(true)}>
            <Icon name="trash" size={16} /> Quiero darme de baja
          </Button>
        </div>
      ) : (
        <form className="profile__form" onSubmit={handleSubmit} noValidate>
          {formError && <Alert tone="error">{formError}</Alert>}
          {capturas > 0 && (
            <Checkbox
              {...field('borrarCapturas', { type: 'checkbox' })}
              label={`Borrar también mis capturas que nadie validó todavía (tienes ${capturas} en total; las validadas se conservan sin tu nombre)`}
            />
          )}
          <div className="profile__row">
            <FormField label="Tu contraseña" error={errors.password}>
              <Input {...field('password')} type="password" autoComplete="current-password" maxLength={72} />
            </FormField>
            <FormField label="Escribe ELIMINAR para confirmar" error={errors.confirmacion}>
              <Input {...field('confirmacion')} autoComplete="off" maxLength={8} />
            </FormField>
          </div>
          <div className="profile__actions">
            <Button type="submit" variant="danger" loading={submitting} disabled={values.confirmacion !== 'ELIMINAR' || !values.password}>
              Eliminar mi cuenta para siempre
            </Button>
            <Button variant="ghost" onClick={() => setOpen(false)}>
              Cancelar
            </Button>
          </div>
        </form>
      )}
    </Panel>
  );
}
