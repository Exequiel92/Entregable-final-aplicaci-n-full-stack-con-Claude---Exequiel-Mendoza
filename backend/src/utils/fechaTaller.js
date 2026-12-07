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
  const diaLimite = Math.min(dia, ultimoDiaDelMes);
  return `${anioLimite}-${String(mes).padStart(2, '0')}-${String(diaLimite).padStart(2, '0')}`;
}

export function parsearFechaInicio(valor, ahora = new Date()) {
  if (typeof valor !== 'string' || !/^\d{4}-\d{2}-\d{2}(?:T.*)?$/u.test(valor)) {
    return null;
  }

  const fechaCalendario = valor.slice(0, 10);
  const inicioDelDia = new Date(`${fechaCalendario}T00:00:00.000Z`);
  if (
    Number.isNaN(inicioDelDia.getTime())
    || inicioDelDia.toISOString().slice(0, 10) !== fechaCalendario
    || Number.isNaN(new Date(valor).getTime())
  ) {
    return null;
  }

  const hoy = fechaCalendarioArgentina(ahora);
  const limite = sumarCincoAniosCalendario(hoy);
  if (fechaCalendario < hoy || fechaCalendario > limite) {
    return null;
  }

  return inicioDelDia;
}
