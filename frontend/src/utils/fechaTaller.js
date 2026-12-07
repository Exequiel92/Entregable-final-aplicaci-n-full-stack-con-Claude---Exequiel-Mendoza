const ZONA_HORARIA_TALLERES = 'America/Argentina/Buenos_Aires';

export function fechaCalendarioArgentina(fecha = new Date()) {
  const partes = new Intl.DateTimeFormat('en-CA', {
    timeZone: ZONA_HORARIA_TALLERES,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).formatToParts(fecha);
  const valores = Object.fromEntries(partes.map(({ type, value }) => [type, value]));
  return `${valores.year}-${valores.month}-${valores.day}`;
}

export function sumarCincoAniosCalendario(fechaCalendario) {
  const [anio, mes, dia] = fechaCalendario.split('-').map(Number);
  const anioLimite = anio + 5;
  const ultimoDiaDelMes = new Date(Date.UTC(anioLimite, mes, 0)).getUTCDate();
  return `${anioLimite}-${String(mes).padStart(2, '0')}-${String(Math.min(dia, ultimoDiaDelMes)).padStart(2, '0')}`;
}

export function fechaInicioEnRango(valor, ahora = new Date()) {
  if (typeof valor !== 'string' || !/^\d{4}-\d{2}-\d{2}$/u.test(valor)) {
    return false;
  }
  const fecha = new Date(`${valor}T00:00:00.000Z`);
  if (Number.isNaN(fecha.getTime()) || fecha.toISOString().slice(0, 10) !== valor) {
    return false;
  }

  const hoy = fechaCalendarioArgentina(ahora);
  return valor >= hoy && valor <= sumarCincoAniosCalendario(hoy);
}
