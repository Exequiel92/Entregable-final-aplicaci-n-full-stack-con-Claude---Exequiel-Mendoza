import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { InscripcionForm } from './InscripcionForm.jsx';
import { inscribirEnTaller } from '../services/inscripcionService.js';

vi.mock('../services/inscripcionService.js', () => ({
  inscribirEnTaller: vi.fn()
}));

const propiedades = { tallerId: '65a000000000000000000001', tallerNombre: 'Cerámica' };

beforeEach(() => {
  inscribirEnTaller.mockResolvedValue({
    success: true,
    data: { tallerId: propiedades.tallerId, lugaresDisponibles: 2 },
    message: 'Inscripción realizada correctamente'
  });
});

afterEach(() => cleanup());

describe('InscripcionForm', () => {
  it('muestra el taller seleccionado y los campos accesibles del formulario', () => {
    render(<InscripcionForm {...propiedades} />);

    expect(screen.getByText('Cerámica')).toBeTruthy();
    expect(screen.getByLabelText('Nombre completo')).toBeTruthy();
    expect(screen.getByLabelText('Correo electrónico')).toBeTruthy();
    expect(screen.queryByLabelText('Apellido')).toBeNull();
    expect(screen.getByRole('button', { name: 'Confirmar inscripción' })).toBeTruthy();
  });

  it('no envía el formulario con datos vacíos o email inválido', async () => {
    render(<InscripcionForm {...propiedades} />);
    fireEvent.change(screen.getByLabelText('Nombre completo'), { target: { value: '   ' } });
    fireEvent.change(screen.getByLabelText('Correo electrónico'), { target: { value: 'email-invalido' } });
    fireEvent.click(screen.getByRole('button', { name: 'Confirmar inscripción' }));

    expect(await screen.findByRole('alert')).toBeTruthy();
    expect(inscribirEnTaller).not.toHaveBeenCalled();
  });

  it('envía los datos normalizados y muestra confirmación', async () => {
    render(<InscripcionForm {...propiedades} />);
    fireEvent.change(screen.getByLabelText('Nombre completo'), { target: { value: '  Ana   María Pérez  ' } });
    fireEvent.change(screen.getByLabelText('Correo electrónico'), {
      target: { value: '  Ana.Maria@Example.COM  ' }
    });
    fireEvent.click(screen.getByRole('button', { name: 'Confirmar inscripción' }));

    await waitFor(() => {
      expect(inscribirEnTaller).toHaveBeenCalledWith(propiedades.tallerId, {
        nombre: 'Ana María Pérez',
        email: 'ana.maria@example.com'
      });
    });
    expect((await screen.findByRole('status')).textContent).toContain('Inscripción realizada correctamente');
  });

  it('muestra el estado de carga y deshabilita el envío mientras espera', async () => {
    let resolver;
    inscribirEnTaller.mockReturnValue(new Promise((resolve) => { resolver = resolve; }));
    render(<InscripcionForm {...propiedades} />);
    fireEvent.change(screen.getByLabelText('Nombre completo'), { target: { value: 'Ana Pérez' } });
    fireEvent.change(screen.getByLabelText('Correo electrónico'), { target: { value: 'ana@example.com' } });
    fireEvent.click(screen.getByRole('button', { name: 'Confirmar inscripción' }));

    expect(await screen.findByText('Enviando inscripción...')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Enviando inscripción...' }).disabled).toBe(true);
    resolver({ success: true, data: {}, message: 'Inscripción realizada correctamente' });
    await screen.findByRole('status');
  });

  it('muestra claramente el error de cupo completo', async () => {
    inscribirEnTaller.mockRejectedValue(new Error('El taller no tiene lugares disponibles'));
    render(<InscripcionForm {...propiedades} />);
    fireEvent.change(screen.getByLabelText('Nombre completo'), { target: { value: 'Ana Pérez' } });
    fireEvent.change(screen.getByLabelText('Correo electrónico'), { target: { value: 'ana@example.com' } });
    fireEvent.click(screen.getByRole('button', { name: 'Confirmar inscripción' }));

    expect((await screen.findByRole('alert')).textContent).toContain('El taller no tiene lugares disponibles');
  });

  it('muestra el error de inscripción duplicada y conserva el formulario editable', async () => {
    inscribirEnTaller.mockRejectedValue(
      new Error('Este correo electrónico ya está inscripto en el taller')
    );
    render(<InscripcionForm {...propiedades} />);
    fireEvent.change(screen.getByLabelText('Nombre completo'), { target: { value: 'Ana Pérez' } });
    fireEvent.change(screen.getByLabelText('Correo electrónico'), {
      target: { value: 'ana@example.com' }
    });
    fireEvent.click(screen.getByRole('button', { name: 'Confirmar inscripción' }));

    expect((await screen.findByRole('alert')).textContent)
      .toBe('Este correo electrónico ya está inscripto en el taller');
    expect(screen.getByLabelText('Nombre completo').value).toBe('Ana Pérez');
    expect(screen.getByLabelText('Correo electrónico').value).toBe('ana@example.com');
    expect(screen.getByRole('button', { name: 'Confirmar inscripción' }).disabled).toBe(false);
  });

  it('muestra claramente cuando el taller ya no existe', async () => {
    inscribirEnTaller.mockRejectedValue(new Error('El taller no existe'));
    render(<InscripcionForm {...propiedades} />);
    fireEvent.change(screen.getByLabelText('Nombre completo'), { target: { value: 'Ana Pérez' } });
    fireEvent.change(screen.getByLabelText('Correo electrónico'), {
      target: { value: 'ana@example.com' }
    });
    fireEvent.click(screen.getByRole('button', { name: 'Confirmar inscripción' }));

    expect((await screen.findByRole('alert')).textContent).toBe('El taller no existe');
  });
});
