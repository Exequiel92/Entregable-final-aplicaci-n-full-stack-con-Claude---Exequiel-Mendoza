import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  fechaCalendarioArgentina,
  parsearFechaInicio,
  sumarCincoAniosCalendario
} from '../../src/utils/fechaTaller.js';

describe('fechas de inicio de taller', () => {
  it('usa la fecha calendario argentina aunque el servidor esté en otro día UTC', () => {
    assert.equal(
      fechaCalendarioArgentina(new Date('2026-03-01T02:30:00.000Z')),
      '2026-02-28'
    );
  });

  it('ajusta el límite de cinco años en años no bisiestos', () => {
    assert.equal(sumarCincoAniosCalendario('2024-02-29'), '2029-02-28');
  });

  it('acepta los extremos del rango y rechaza fechas pasadas o superiores', () => {
    const ahora = new Date('2026-03-15T15:00:00.000Z');
    assert.equal(parsearFechaInicio('2026-03-15', ahora).toISOString(), '2026-03-15T00:00:00.000Z');
    assert.equal(parsearFechaInicio('2031-03-15', ahora).toISOString(), '2031-03-15T00:00:00.000Z');
    assert.equal(parsearFechaInicio('2026-03-14', ahora), null);
    assert.equal(parsearFechaInicio('2031-03-16', ahora), null);
    assert.equal(parsearFechaInicio('2026-02-30', ahora), null);
  });
});
