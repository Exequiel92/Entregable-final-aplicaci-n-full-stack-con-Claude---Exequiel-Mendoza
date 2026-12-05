import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { CrearTallerModal } from './CrearTallerModal.jsx';
import { crearTaller } from '../services/inscripcionService.js';

vi.mock('../services/inscripcionService.js', () => ({
  crearTaller: vi.fn()
}));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe('CrearTallerModal', () => {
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
    fireEvent.change(screen.getByLabelText('Fecha de inicio'), { target: { value: '2027-06-01' } });
    fireEvent.click(screen.getByRole('button', { name: 'Crear taller' }));

    await waitFor(() => expect(crearTaller).toHaveBeenCalledWith({
      nombre: 'Dibujo',
      descripcion: 'Técnicas iniciales.',
      cupo: 5,
      fechaInicio: '2027-06-01'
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
    fireEvent.change(screen.getByLabelText('Fecha de inicio'), { target: { value: '2027-05-05' } });
    fireEvent.click(screen.getByRole('button', { name: 'Crear taller' }));

    expect(screen.getByRole('button', { name: 'Creando...' }).disabled).toBe(true);
    expect(screen.getByLabelText('Nombre').disabled).toBe(true);
    fireEvent.click(screen.getByRole('button', { name: 'Creando...' }));
    expect(crearTaller).toHaveBeenCalledOnce();

    completarSolicitud({ success: true, data: {}, message: 'Taller creado correctamente' });
    await waitFor(() => expect(onClose).toHaveBeenCalledOnce());
  });
});
