import { initials } from '../../lib/format.js';
import './Avatar.css';

/** Avatar: la foto de perfil si existe; si no, las iniciales sobre el color de marca. */
export function Avatar({ name, src, size = 36 }) {
  if (src) {
    return <img className="avatar avatar--photo" src={src} alt="" width={size} height={size} style={{ width: size, height: size }} />;
  }
  return (
    <span className="avatar" style={{ width: size, height: size, fontSize: size * 0.38 }} aria-hidden="true">
      {initials(name)}
    </span>
  );
}
