/** URL de la foto de perfil (con la fecha de cambio para que el navegador no muestre una vieja), o null. */
export const photoUrl = (u) => (u?.foto_en ? `/api/cuenta/foto/${u.id}?v=${new Date(u.foto_en).getTime()}` : null);
