export function normalizarNombreTaller(nombre) {
  return nombre
    .normalize('NFC')
    .replace(/\s+/gu, ' ')
    .trim()
    .toLocaleLowerCase('es-AR');
}
