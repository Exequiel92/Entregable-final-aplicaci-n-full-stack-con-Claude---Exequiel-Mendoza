import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { App } from './App.jsx';
import { fechaCalendarioArgentina } from './utils/fechaTaller.js';
import {
  actualizarInscripcion,
  crearTaller,
  eliminarTalleres,
  eliminarInscripcion,
  inscribirEnTaller,
  listarTalleresParaGestion,
  listarTalleresDisponibles,
  obtenerInscriptos
} from './services/inscripcionService.js';

vi.mock('./services/inscripcionService.js', () => ({
  actualizarInscripcion: vi.fn(),
  crearTaller: vi.fn(),
  eliminarTalleres: vi.fn(),
  eliminarInscripcion: vi.fn(),
  inscribirEnTaller: vi.fn(),
  listarTalleresParaGestion: vi.fn(),
  listarTalleresDisponibles: vi.fn(),
  obtenerInscriptos: vi.fn()
}));

const talleres = [
  {
    _id: 'taller-1',
    nombre: 'Cerámica',
    descripcion: 'Técnicas para crear piezas en arcilla.',
    fechaInicio: '2027-03-15T12:00:00.000Z',
    cantidadInscriptos: 15,
    lugaresDisponibles: 2
  },
  {
    _id: 'taller-2',
    nombre: 'Fotografía',
    descripcion: 'Introducción a la fotografía urbana.',
    fechaInicio: '2027-04-20T12:00:00.000Z',
    cantidadInscriptos: 4,
    lugaresDisponibles: 1
  },
  {
    _id: 'taller-3',
    nombre: 'Danza',
    descripcion: 'Taller completo.',
    fechaInicio: '2027-05-10T12:00:00.000Z',
    cantidadInscriptos: 8,
    lugaresDisponibles: 0
  }
];

beforeEach(() => {
  listarTalleresParaGestion.mockResolvedValue([]);
});

afterEach(() => cleanup());

describe('App', () => {
  it('ordena los talleres con colación española y conserva el orden al filtrar y limpiar', async () => {
    const talleresDesordenados = ['Zorro', 'Ñandú', 'Árbol', 'abeja', 'Nube']
      .map((nombre, index) => ({
        ...talleres[0],
        _id: `taller-${index}`,
        nombre
      }));
    listarTalleresDisponibles.mockResolvedValue(talleresDesordenados);
    render(<App />);

    await screen.findByRole('heading', { name: 'abeja', level: 3 });
    const obtenerNombres = () => (
      [...document.querySelectorAll('.workshop-item h3')].map(({ textContent }) => textContent)
    );
    const ordenEsperado = ['abeja', 'Árbol', 'Nube', 'Ñandú', 'Zorro'];
    const buscador = screen.getByRole('searchbox', { name: 'Buscar taller por nombre' });

    expect(obtenerNombres()).toEqual(ordenEsperado);

    fireEvent.change(buscador, { target: { value: ' ñaN ' } });
    expect(obtenerNombres()).toEqual(['Ñandú']);

    fireEvent.change(buscador, { target: { value: '' } });
    expect(obtenerNombres()).toEqual(ordenEsperado);
  });

  it('filtra talleres por nombre ignorando mayúsculas y espacios sobrantes, y los recupera al limpiar', async () => {
    listarTalleresDisponibles.mockResolvedValue(talleres);
    render(<App />);

    await screen.findByText('Cerámica');
    const buscador = screen.getByRole('searchbox', { name: 'Buscar taller por nombre' });
    fireEvent.change(buscador, { target: { value: '  cErÁmIcA   ' } });

    expect(screen.getByText('Cerámica')).toBeTruthy();
    expect(screen.queryByText('Fotografía')).toBeNull();
    expect(screen.queryByText('Danza')).toBeNull();

    fireEvent.change(buscador, { target: { value: '' } });
    expect(screen.getByText('Fotografía')).toBeTruthy();
    expect(screen.getByText('Danza')).toBeTruthy();
  });

  it('muestra un mensaje cuando la búsqueda no encuentra talleres', async () => {
    listarTalleresDisponibles.mockResolvedValue(talleres);
    render(<App />);

    await screen.findByText('Cerámica');
    fireEvent.change(screen.getByRole('searchbox', { name: 'Buscar taller por nombre' }), {
      target: { value: 'grabado' }
    });

    expect(screen.getByText('No se encontraron talleres que coincidan con tu búsqueda')).toBeTruthy();
    expect(screen.queryByText('Cerámica')).toBeNull();
  });

  it('abre la gestión de eliminación, confirma y actualiza la lista', async () => {
    listarTalleresDisponibles
      .mockResolvedValueOnce(talleres)
      .mockResolvedValueOnce(talleres.slice(0, 2));
    listarTalleresParaGestion.mockResolvedValue(talleres);
    eliminarTalleres.mockResolvedValue({
      success: true,
      data: { deletedCount: 1, deletedIds: ['taller-3'] },
      message: 'Talleres eliminados correctamente'
    });
    render(<App />);

    await screen.findByText('Cerámica');
    fireEvent.click(screen.getByRole('button', { name: 'Eliminar talleres' }));
    const dialog = await screen.findByRole('dialog', { name: 'Eliminar talleres' });
    fireEvent.click(within(dialog).getByLabelText('Seleccionar Danza'));
    fireEvent.click(within(dialog).getByRole('button', { name: 'Eliminar seleccionados (1)' }));
    fireEvent.click(screen.getByRole('button', { name: 'Confirmar eliminación' }));

    await waitFor(() => expect(eliminarTalleres).toHaveBeenCalledWith(['taller-3']));
    expect(await screen.findByText('Talleres eliminados correctamente')).toBeTruthy();
    expect(await screen.findByText('Cerámica')).toBeTruthy();
    expect(listarTalleresDisponibles).toHaveBeenCalledTimes(2);
  });

  it('crea un taller desde el modal y actualiza el listado', async () => {
    const fecha = new Date(`${fechaCalendarioArgentina()}T00:00:00.000Z`);
    fecha.setUTCDate(fecha.getUTCDate() + 1);
    const fechaInicio = fecha.toISOString().slice(0, 10);
    const tallerNuevo = {
      _id: 'taller-nuevo',
      nombre: 'Dibujo',
      descripcion: 'Técnicas iniciales.',
      fechaInicio: `${fechaInicio}T00:00:00.000Z`,
      cantidadInscriptos: 0,
      lugaresDisponibles: 4
    };
    listarTalleresDisponibles
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([tallerNuevo]);
    crearTaller.mockResolvedValue({
      success: true,
      data: tallerNuevo,
      message: 'Taller creado correctamente'
    });
    render(<App />);

    await screen.findByText('En este momento no hay talleres con lugares disponibles.');
    fireEvent.click(screen.getByRole('button', { name: 'Crear taller' }));

    const dialog = screen.getByRole('dialog', { name: 'Crear taller' });
    fireEvent.change(within(dialog).getByLabelText('Nombre'), { target: { value: 'Dibujo' } });
    fireEvent.change(within(dialog).getByLabelText('Descripción'), { target: { value: 'Técnicas iniciales.' } });
    fireEvent.change(within(dialog).getByLabelText('Cupo'), { target: { value: '4' } });
    fireEvent.change(within(dialog).getByLabelText('Fecha de inicio'), { target: { value: fechaInicio } });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Crear taller' }));

    await waitFor(() => expect(crearTaller).toHaveBeenCalledWith({
      nombre: 'Dibujo',
      descripcion: 'Técnicas iniciales.',
      cupo: 4,
      fechaInicio
    }));
    expect(await screen.findByText('Dibujo')).toBeTruthy();
    expect(await screen.findByText('Taller creado correctamente')).toBeTruthy();
    expect(screen.queryByRole('dialog', { name: 'Crear taller' })).toBeNull();
    expect(listarTalleresDisponibles).toHaveBeenCalledTimes(2);
  });

  it('presenta los talleres y abre el modal de inscripción', async () => {
    listarTalleresDisponibles.mockResolvedValue(talleres);
    render(<App />);

    expect(await screen.findByText('Cerámica')).toBeTruthy();
    expect(screen.getByText('Técnicas para crear piezas en arcilla.')).toBeTruthy();
    expect(screen.getByText(/15 de marzo de 2027/u)).toBeTruthy();
    expect(screen.getByText('15 personas inscriptas')).toBeTruthy();
    expect(screen.getByText('2 lugares disponibles')).toBeTruthy();

    fireEvent.click(screen.getAllByRole('button', { name: 'Inscribirme' })[0]);
    expect(screen.getByRole('dialog')).toBeTruthy();
    expect(screen.getByText('Cerámica', { selector: '.workshop-name' })).toBeTruthy();
    expect(screen.getByLabelText('Nombre completo')).toBeTruthy();
    expect(screen.getByLabelText('Correo electrónico')).toBeTruthy();
    expect(screen.queryByLabelText('Apellido')).toBeNull();
  });

  it('cierra el modal de inscripción con Escape y con el botón visible', async () => {
    listarTalleresDisponibles.mockResolvedValue(talleres);
    render(<App />);
    await screen.findByText('Cerámica');
    fireEvent.click(screen.getAllByRole('button', { name: 'Inscribirme' })[0]);
    fireEvent.mouseDown(screen.getByRole('dialog'));
    expect(screen.getByRole('dialog')).toBeTruthy();
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).toBeNull();

    fireEvent.click(screen.getAllByRole('button', { name: 'Inscribirme' })[0]);
    fireEvent.click(screen.getByRole('button', { name: 'Cerrar' }));
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('no permite abrir la inscripción para un taller sin cupo', async () => {
    listarTalleresDisponibles.mockResolvedValue(talleres);
    render(<App />);

    await screen.findByText('Danza');
    const tarjetaCompleta = screen.getByText('Danza').closest('li');
    expect(tarjetaCompleta.querySelector('.select-button').disabled).toBe(true);
    expect(tarjetaCompleta.querySelector('.roster-button').disabled).toBe(false);
  });

  it('muestra el estado vacío cuando no hay talleres disponibles', async () => {
    listarTalleresDisponibles.mockResolvedValue([]);
    render(<App />);

    expect(await screen.findByText('En este momento no hay talleres con lugares disponibles.')).toBeTruthy();
  });

  it('muestra un error de carga y permite reintentar', async () => {
    listarTalleresDisponibles
      .mockRejectedValueOnce(new Error('No se pudo conectar con el servidor.'))
      .mockResolvedValueOnce(talleres);
    render(<App />);

    expect(await screen.findByRole('alert')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Reintentar' }));
    expect(await screen.findByText('Cerámica')).toBeTruthy();
    expect(listarTalleresDisponibles).toHaveBeenCalledTimes(2);
  });

  it('inscribe con nombre completo y email; actualiza cupos y permite otro taller', async () => {
    listarTalleresDisponibles
      .mockResolvedValueOnce(talleres)
      .mockResolvedValueOnce([talleres[1], talleres[2]]);
    inscribirEnTaller.mockResolvedValue({
      success: true,
      data: { tallerId: 'taller-1', lugaresDisponibles: 0 },
      message: 'Inscripción realizada correctamente.'
    });
    render(<App />);

    await screen.findByText('Cerámica');
    fireEvent.click(screen.getAllByRole('button', { name: 'Inscribirme' })[0]);
    fireEvent.change(screen.getByLabelText('Nombre completo'), { target: { value: 'Ana María Pérez' } });
    fireEvent.change(screen.getByLabelText('Correo electrónico'), { target: { value: 'ana@example.com' } });
    fireEvent.click(screen.getByRole('button', { name: 'Confirmar inscripción' }));

    await waitFor(() => expect(inscribirEnTaller).toHaveBeenCalledWith('taller-1', {
      nombre: 'Ana María Pérez',
      email: 'ana@example.com'
    }));
    expect(await screen.findByRole('status')).toBeTruthy();
    await waitFor(() => expect(listarTalleresDisponibles).toHaveBeenCalledTimes(2));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(screen.queryByText('Cerámica')).toBeNull();
    fireEvent.click(screen.getByText('Fotografía').closest('li').querySelector('.select-button'));
    expect(screen.getByRole('dialog')).toBeTruthy();
  });

  it('muestra la lista de inscriptos y cierra su modal con Escape', async () => {
    listarTalleresDisponibles.mockResolvedValue(talleres);
    obtenerInscriptos.mockResolvedValue({
      tallerId: 'taller-1',
      lugaresDisponibles: 1,
      inscriptos: [{ _id: 'inscription-1', nombre: 'Ada Lovelace', email: 'ada@example.com' }]
    });
    render(<App />);

    await screen.findByText('Cerámica');
    fireEvent.click(screen.getAllByRole('button', { name: 'Ver inscriptos' })[0]);
    expect(await screen.findByRole('dialog')).toBeTruthy();
    expect(screen.getByRole('columnheader', { name: 'Identificador' })).toBeTruthy();
    expect(screen.getByText('inscription-1')).toBeTruthy();
    expect(screen.getByRole('columnheader', { name: 'Nombre completo' })).toBeTruthy();
    expect(screen.queryByRole('columnheader', { name: 'Apellido' })).toBeNull();
    expect(screen.getByText('ada@example.com')).toBeTruthy();
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('muestra inscripciones heredadas sin ID como solo lectura', async () => {
    listarTalleresDisponibles.mockResolvedValue(talleres);
    obtenerInscriptos.mockResolvedValue({
      tallerId: 'taller-1',
      lugaresDisponibles: 1,
      inscriptos: [
        { _id: null, nombre: 'Ada Lovelace', email: 'ada@example.com' },
        { _id: 'inscription-2', nombre: 'Grace Hopper', email: 'grace@example.com' }
      ]
    });
    render(<App />);

    await screen.findByText('Cerámica');
    fireEvent.click(screen.getAllByRole('button', { name: 'Ver inscriptos' })[0]);
    await screen.findByText('ada@example.com');

    const filaHeredada = screen.getByText('Ada Lovelace').closest('tr');
    expect(within(filaHeredada).getByText('Sin identificador (solo lectura)')).toBeTruthy();
    expect(within(filaHeredada).getByRole('button', { name: 'Editar' }).disabled).toBe(true);
    expect(within(filaHeredada).getByRole('button', { name: 'Eliminar inscripción' }).disabled).toBe(true);

    const filaIdentificada = screen.getByText('Grace Hopper').closest('tr');
    expect(within(filaIdentificada).getByRole('button', { name: 'Editar' }).disabled).toBe(false);
    expect(within(filaIdentificada).getByRole('button', { name: 'Eliminar inscripción' }).disabled).toBe(false);
    expect(actualizarInscripcion).not.toHaveBeenCalled();
    expect(eliminarInscripcion).not.toHaveBeenCalled();
  });

  it('abre la edición en un modal separado con los datos precargados y permite cancelarla', async () => {
    listarTalleresDisponibles.mockResolvedValue(talleres);
    obtenerInscriptos.mockResolvedValue({
      tallerId: 'taller-1',
      lugaresDisponibles: 1,
      inscriptos: [{ _id: 'inscription-1', nombre: 'Ada Lovelace', email: 'ada@example.com' }]
    });
    render(<App />);

    await screen.findByText('Cerámica');
    fireEvent.click(screen.getAllByRole('button', { name: 'Ver inscriptos' })[0]);
    await screen.findByText('ada@example.com');
    const editar = screen.getByRole('button', { name: 'Editar' });
    const eliminar = screen.getByRole('button', { name: 'Eliminar inscripción' });
    expect(editar.type).toBe('button');
    expect(eliminar.type).toBe('button');
    expect(editar.classList.contains('edit-action')).toBe(true);
    expect(eliminar.classList.contains('danger-action')).toBe(true);

    fireEvent.click(editar);
    expect(screen.getByRole('dialog', { name: 'Editar inscripción' })).toBeTruthy();
    expect(screen.getByLabelText('Nombre completo').value).toBe('Ada Lovelace');
    expect(screen.getByLabelText('Correo electrónico').value).toBe('ada@example.com');
    expect(screen.getAllByRole('dialog')).toHaveLength(2);

    fireEvent.click(screen.getByRole('button', { name: 'Cancelar', exact: true }));
    expect(screen.queryByRole('dialog', { name: 'Editar inscripción' })).toBeNull();
    expect(screen.getByRole('dialog', { name: 'Personas inscriptas' })).toBeTruthy();
    expect(actualizarInscripcion).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: 'Editar' }));
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByRole('dialog', { name: 'Editar inscripción' })).toBeNull();
    expect(screen.getByRole('dialog', { name: 'Personas inscriptas' })).toBeTruthy();
  });

  it('muestra cuando todavía no hay inscriptos', async () => {
    listarTalleresDisponibles.mockResolvedValue(talleres);
    obtenerInscriptos.mockResolvedValue({ tallerId: 'taller-1', lugaresDisponibles: 2, inscriptos: [] });
    render(<App />);

    await screen.findByText('Cerámica');
    fireEvent.click(screen.getAllByRole('button', { name: 'Ver inscriptos' })[0]);
    expect(await screen.findByText('Todavía no hay personas inscriptas en este taller.')).toBeTruthy();
  });

  it('permite editar y dar de baja con confirmación y actualiza los cupos', async () => {
    listarTalleresDisponibles.mockResolvedValue(talleres);
    obtenerInscriptos
      .mockResolvedValueOnce({
        tallerId: 'taller-1',
        lugaresDisponibles: 1,
        inscriptos: [{ _id: 'inscription-1', nombre: 'Ada Lovelace', email: 'ada@example.com' }]
      })
      .mockResolvedValueOnce({
        tallerId: 'taller-1',
        lugaresDisponibles: 1,
        inscriptos: [{ _id: 'inscription-1', nombre: 'Augusta Ada King', email: 'ada@example.com' }]
      })
      .mockResolvedValueOnce({ tallerId: 'taller-1', lugaresDisponibles: 2, inscriptos: [] });
    actualizarInscripcion.mockResolvedValue({ success: true, message: 'Inscripción actualizada correctamente.' });
    eliminarInscripcion.mockResolvedValue({ success: true, message: 'Inscripción cancelada correctamente.' });
    render(<App />);

    await screen.findByText('Cerámica');
    fireEvent.click(screen.getAllByRole('button', { name: 'Ver inscriptos' })[0]);
    fireEvent.click(await screen.findByRole('button', { name: 'Editar' }));
    expect(screen.getByRole('dialog', { name: 'Editar inscripción' })).toBeTruthy();
    fireEvent.change(screen.getByLabelText('Nombre completo'), { target: { value: 'Augusta Ada King' } });
    fireEvent.click(screen.getByRole('button', { name: 'Guardar cambios' }));
    await waitFor(() => expect(actualizarInscripcion).toHaveBeenCalledWith('taller-1', 'inscription-1', {
      nombre: 'Augusta Ada King', email: 'ada@example.com'
    }));
    expect(await screen.findByText('Augusta Ada King')).toBeTruthy();
    expect(screen.queryByRole('dialog', { name: 'Editar inscripción' })).toBeNull();
    expect(await screen.findByRole('status')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Eliminar inscripción' }));
    expect(screen.getByRole('dialog', { name: 'Confirmar baja de inscripción' })).toBeTruthy();
    expect(screen.getByText('¿Estás seguro de que deseas eliminar la inscripción de Augusta Ada King del taller Cerámica?')).toBeTruthy();
    const accionesBaja = screen.getByRole('dialog', { name: 'Confirmar baja de inscripción' })
      .querySelector('.modal-actions');
    expect(accionesBaja.children[0].classList.contains('danger-button')).toBe(true);
    expect(accionesBaja.children[1].classList.contains('secondary-button')).toBe(true);
    fireEvent.click(screen.getByRole('button', { name: 'Cancelar', exact: true }));
    expect(eliminarInscripcion).not.toHaveBeenCalled();
    expect(screen.getByRole('dialog', { name: 'Personas inscriptas' })).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Eliminar inscripción' }));
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByRole('dialog', { name: 'Confirmar baja de inscripción' })).toBeNull();
    expect(screen.getByRole('dialog', { name: 'Personas inscriptas' })).toBeTruthy();
    expect(eliminarInscripcion).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: 'Eliminar inscripción' }));
    expect(screen.getByRole('dialog', { name: 'Confirmar baja de inscripción' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Confirmar baja' }));
    await waitFor(() => expect(eliminarInscripcion).toHaveBeenCalledWith('taller-1', 'inscription-1'));
    expect(await screen.findByText('Todavía no hay personas inscriptas en este taller.')).toBeTruthy();
    expect(listarTalleresDisponibles).toHaveBeenCalledTimes(3);
  });

  it('impide enviar inscripción si faltan campos', async () => {
    listarTalleresDisponibles.mockResolvedValue(talleres);
    render(<App />);
    await screen.findByText('Cerámica');
    fireEvent.click(screen.getAllByRole('button', { name: 'Inscribirme' })[0]);
    fireEvent.click(screen.getByRole('button', { name: 'Confirmar inscripción' }));
    expect(await screen.findByRole('alert')).toBeTruthy();
    expect(inscribirEnTaller).not.toHaveBeenCalled();
  });

  it('muestra errores del servidor al editar o dar de baja una inscripción', async () => {
    listarTalleresDisponibles.mockResolvedValue(talleres);
    obtenerInscriptos.mockResolvedValue({
      tallerId: 'taller-1',
      lugaresDisponibles: 1,
      inscriptos: [{ _id: 'inscription-1', nombre: 'Ada Lovelace', email: 'ada@example.com' }]
    });
    actualizarInscripcion.mockRejectedValue(new Error('Ese email ya está registrado en el taller.'));
    eliminarInscripcion.mockRejectedValue(new Error('La persona no está inscripta en este taller'));
    render(<App />);

    await screen.findByText('Cerámica');
    fireEvent.click(screen.getAllByRole('button', { name: 'Ver inscriptos' })[0]);
    fireEvent.click(await screen.findByRole('button', { name: 'Editar' }));
    fireEvent.change(screen.getByLabelText('Nombre completo'), { target: { value: 'Nombre conservado' } });
    fireEvent.click(screen.getByRole('button', { name: 'Guardar cambios' }));
    expect((await screen.findByRole('alert')).textContent).toContain('Ese email ya está registrado');
    expect(screen.getByLabelText('Nombre completo').value).toBe('Nombre conservado');
    expect(screen.getByLabelText('Correo electrónico').value).toBe('ada@example.com');

    fireEvent.click(screen.getByRole('button', { name: 'Eliminar inscripción' }));
    fireEvent.click(screen.getByRole('button', { name: 'Confirmar baja' }));
    expect((await screen.findByRole('alert')).textContent)
      .toContain('La persona no está inscripta en este taller');
    expect(screen.getByText('ada@example.com')).toBeTruthy();
  });
});
