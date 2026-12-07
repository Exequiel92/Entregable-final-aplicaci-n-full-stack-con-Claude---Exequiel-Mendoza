export const NOMBRE_NORMALIZADO_INDEX = {
  key: { nombreNormalizado: 1 },
  options: {
    unique: true,
    name: 'nombre_normalizado_unique',
    partialFilterExpression: { nombreNormalizado: { $type: 'string' } }
  }
};

export function normalizarNombreTaller(nombre) {
  return nombre
    .normalize('NFC')
    .replace(/\s+/gu, ' ')
    .trim()
    .toLocaleLowerCase('es-AR');
}
