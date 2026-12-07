import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { CrearTallerModal } from './CrearTallerModal.jsx';
import { crearTaller, listarTalleresParaGestion } from '../services/inscripcionService.js';
import { fechaCalendarioArgentina } from '../utils/fechaTaller.js';

vi.mock('../services/inscripcionService.js', () => ({
  crearTaller: vi.fn(),
  listarTalleresParaGestion: vi.fn()
}));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

function sumarDias(fecha, dias) {
  const date = new Date(`${fecha}T00:00:00.000Z`);
  date.setUTCDate(date.getUTCDate() + dias);
  return date.toISOString().slice(0, 10);
}

describe('CrearTallerModal', () => {
  beforeEach(() => {
    listarTalleresParaGestion.mockResolvedValue([]);
  });

  it('valida campos requeridos y un cupo entero positivo antes de enviar', async () => {
    render(<CrearTallerModal onClose={vi.fn()} onCreated={vi.fn()} />);
    const form = screen.getByRole('dialog', { name: 'Crear taller' }).querySelector('form');

    fireEvent.submit(form);
    expect(await screen.findByRole('alert')).toBeTruthy();
    expect(crearTaller).not.toHaveBeenCalled();

    fireEvent.change(screen.getByLabelText('Nombre'), { target: { value: 'Dibujo' } });
    fireEvent.change(screen.getByLabelText('Descripción'), { target: { value: 'Técnicas iniciales.' } });
    fireEvent.change(screen.getByLabelText('Cupo'), { target: { value: '1.5' } });
    fireEvent.change(screen.getByLabelText('Fecha de inicio'), { target: { value: '2027-06-01' } });
    fireEvent.submit(form);

    expect(await screen.findByRole('alert')).toBeTruthy();
    expect(crearTaller).not.toHaveBeenCalled();
  });

  it('crea el taller, avisa al componente padre y muestra errores del servidor', async () => {
    const onClose = vi.fn();
    const onCreated = vi.fn();
    const fechaInicio = sumarDias(fechaCalendarioArgentina(new Date()), 1);
    const response = {
      success: true,
      data: { _id: 'taller-1' },
      message: 'Taller creado correctamente'
    };
    crearTaller.mockResolvedValueOnce(response).mockRejectedValueOnce(new Error(
      'El backend no reconoce la ruta de creación (HTTP 404). Reinicialo para cargar las rutas actualizadas.'
    ));
    render(<CrearTallerModal onClose={onClose} onCreated={onCreated} />);

    fireEvent.change(screen.getByLabelText('Nombre'), { target: { value: 'Dibujo' } });
    fireEvent.change(screen.getByLabelText('Descripción'), { target: { value: 'Técnicas iniciales.' } });
    fireEvent.change(screen.getByLabelText('Cupo'), { target: { value: '5' } });
    fireEvent.change(screen.getByLabelText('Fecha de inicio'), { target: { value: fechaInicio } });
    fireEvent.click(screen.getByRole('button', { name: 'Crear taller' }));

    await waitFor(() => expect(crearTaller).toHaveBeenCalledWith({
      nombre: 'Dibujo',
      descripcion: 'Técnicas iniciales.',
      cupo: 5,
      fechaInicio
    }));
    expect(onCreated).toHaveBeenCalledWith(response);
    expect(onClose).toHaveBeenCalledOnce();

    fireEvent.change(screen.getByLabelText('Nombre'), { target: { value: 'Cerámica' } });
    fireEvent.click(screen.getByRole('button', { name: 'Crear taller' }));
    expect((await screen.findByRole('alert')).textContent).toContain('ruta de creación (HTTP 404)');
  });

  it('deshabilita el formulario mientras espera la respuesta y evita reenvíos', async () => {
    let completarSolicitud;
    const onClose = vi.fn();
    crearTaller.mockReturnValue(new Promise((resolve) => {
      completarSolicitud = resolve;
    }));
    render(<CrearTallerModal onClose={onClose} onCreated={vi.fn()} />);

    fireEvent.change(screen.getByLabelText('Nombre'), { target: { value: 'Coro' } });
    fireEvent.change(screen.getByLabelText('Descripción'), { target: { value: 'Turno mañana' } });
    fireEvent.change(screen.getByLabelText('Cupo'), { target: { value: '15' } });
    fireEvent.change(screen.getByLabelText('Fecha de inicio'), {
      target: { value: sumarDias(fechaCalendarioArgentina(new Date()), 1) }
    });
    fireEvent.click(screen.getByRole('button', { name: 'Crear taller' }));

    expect(screen.getByRole('button', { name: 'Creando...' }).disabled).toBe(true);
    expect(screen.getByLabelText('Nombre').disabled).toBe(true);
    fireEvent.click(screen.getByRole('button', { name: 'Creando...' }));
    expect(crearTaller).toHaveBeenCalledOnce();

    completarSolicitud({ success: true, data: {}, message: 'Taller creado correctamente' });
    await waitFor(() => expect(onClose).toHaveBeenCalledOnce());
  });

  it('valida duplicados normalizando mayúsculas y espacios antes de enviar', async () => {
    listarTalleresParaGestion.mockResolvedValue([{
      _id: 'taller-1',
      nombre: 'Cerámica inicial'
    }]);
    render(<CrearTallerModal onClose={vi.fn()} onCreated={vi.fn()} />);
    await waitFor(() => expect(listarTalleresParaGestion).toHaveBeenCalledOnce());

    fireEvent.change(screen.getByLabelText('Nombre'), {
      target: { value: '  CERÁMICA   INICIAL  ' }
    });

    expect((await screen.findByRole('alert')).textContent).toMatch(/ya existe un taller con ese nombre/iu);
    expect(crearTaller).not.toHaveBeenCalled();
  });

  it('rechaza fechas fuera del rango calendario y expone el rango permitido al formulario', async () => {
    const hoy = fechaCalendarioArgentina(new Date());
    const onCreated = vi.fn();
    render(<CrearTallerModal onClose={vi.fn()} onCreated={onCreated} />);
    await waitFor(() => expect(listarTalleresParaGestion).toHaveBeenCalledOnce());

    const fechaInput = screen.getByLabelText('Fecha de inicio');
    expect(fechaInput.min).toBe(hoy);
    expect(fechaInput.max).not.toBe('');
    fireEvent.change(screen.getByLabelText('Nombre'), { target: { value: 'Dibujo' } });
    fireEvent.change(screen.getByLabelText('Descripción'), { target: { value: 'Técnicas iniciales.' } });
    fireEvent.change(screen.getByLabelText('Cupo'), { target: { value: '5' } });
    fireEvent.change(fechaInput, { target: { value: sumarDias(hoy, -1) } });
    fireEvent.submit(screen.getByRole('dialog', { name: 'Crear taller' }).querySelector('form'));

    expect((await screen.findByRole('alert')).textContent).toMatch(/entre hoy y los próximos cinco años/iu);
    expect(crearTaller).not.toHaveBeenCalled();
    expect(onCreated).not.toHaveBeenCalled();
  });
});
