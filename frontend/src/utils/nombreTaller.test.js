import { describe, expect, it } from 'vitest';
import { normalizarNombreTaller } from './nombreTaller.js';

describe('normalizarNombreTaller', () => {
  it('ignora mayúsculas, espacios externos e internos repetidos', () => {
    expect(normalizarNombreTaller('  Cerámica   Inicial  ')).toBe('cerámica inicial');
  });

  it('normaliza formas Unicode equivalentes', () => {
    expect(normalizarNombreTaller('Cafe\u0301')).toBe('café');
  });
});
