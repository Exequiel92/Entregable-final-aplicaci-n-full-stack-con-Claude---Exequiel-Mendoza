import { describe, expect, it } from 'vitest';
import {
  fechaCalendarioArgentina,
  fechaInicioEnRango,
  sumarCincoAniosCalendario
} from './fechaTaller.js';

describe('fechas de inicio de taller', () => {
  it('calcula el día calendario de Argentina incluso cerca del cambio UTC', () => {
    expect(fechaCalendarioArgentina(new Date('2026-03-01T02:30:00.000Z'))).toBe('2026-02-28');
  });

  it('limita cinco años calendario y ajusta el 29 de febrero al último día válido', () => {
    expect(sumarCincoAniosCalendario('2024-02-29')).toBe('2029-02-28');
  });

  it('incluye ambos extremos y rechaza fechas pasadas o posteriores al límite', () => {
    const hoy = '2026-03-15';
    const limite = '2031-03-15';
    expect(fechaInicioEnRango(hoy, new Date('2026-03-15T12:00:00.000Z'))).toBe(true);
    expect(fechaInicioEnRango(limite, new Date('2026-03-15T12:00:00.000Z'))).toBe(true);
    expect(fechaInicioEnRango('2026-03-14', new Date('2026-03-15T12:00:00.000Z'))).toBe(false);
    expect(fechaInicioEnRango('2031-03-16', new Date('2026-03-15T12:00:00.000Z'))).toBe(false);
    expect(fechaInicioEnRango('2026-02-30', new Date('2026-03-15T12:00:00.000Z'))).toBe(false);
  });
});
