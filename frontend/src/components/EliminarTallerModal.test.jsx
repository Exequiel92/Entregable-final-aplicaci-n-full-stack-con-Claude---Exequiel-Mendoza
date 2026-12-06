import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { EliminarTallerModal } from './EliminarTallerModal.jsx';
import { eliminarTalleres, listarTalleresParaGestion } from '../services/inscripcionService.js';

vi.mock('../services/inscripcionService.js', () => ({
  eliminarTalleres: vi.fn(),
  listarTalleresParaGestion: vi.fn()
}));

const talleres = [
  { _id: 'taller-1', nombre: 'Cerámica', cantidadInscriptos: 2, lugaresDisponibles: 3 },
  { _id: 'taller-2', nombre: 'Danza', cantidadInscriptos: 8, lugaresDisponibles: 0 }
];

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe('EliminarTallerModal', () => {
  beforeEach(() => {
    listarTalleresParaGestion.mockResolvedValue(talleres);
  });

  it('permite seleccionar varios talleres y confirmar una baja agrupada', async () => {
    const response = {
      success: true,
      data: { deletedCount: 2, deletedIds: ['taller-1', 'taller-2'] },
      message: 'Se eliminaron 2 talleres.'
    };
    const onClose = vi.fn();
    const onDeleted = vi.fn();
    eliminarTalleres.mockResolvedValue(response);
    render(<EliminarTallerModal onClose={onClose} onDeleted={onDeleted} />);

    const dialog = await screen.findByRole('dialog', { name: 'Eliminar talleres' });
    fireEvent.click(within(dialog).getByLabelText('Seleccionar Cerámica'));
    fireEvent.click(within(dialog).getByLabelText('Seleccionar Danza'));
    fireEvent.click(within(dialog).getByRole('button', { name: 'Eliminar seleccionados (2)' }));

    const confirmacion = screen.getByRole('dialog', { name: 'Confirmar eliminación de talleres' });
    expect(within(confirmacion).getByText(/Cerámica.*Danza/u)).toBeTruthy();
    fireEvent.click(within(confirmacion).getByRole('button', { name: 'Confirmar eliminación' }));

    await waitFor(() => expect(eliminarTalleres).toHaveBeenCalledWith(['taller-1', 'taller-2']));
    expect(onDeleted).toHaveBeenCalledWith(response);
    expect(onClose).toHaveBeenCalledOnce();
  });

  it('conserva selección y muestra el error si falla la eliminación', async () => {
    eliminarTalleres.mockRejectedValue(new Error('Uno o más talleres ya no existen'));
    render(<EliminarTallerModal onClose={vi.fn()} onDeleted={vi.fn()} />);

    const dialog = await screen.findByRole('dialog', { name: 'Eliminar talleres' });
    fireEvent.click(within(dialog).getByLabelText('Seleccionar Danza'));
    fireEvent.click(within(dialog).getByRole('button', { name: 'Eliminar seleccionados (1)' }));
    fireEvent.click(screen.getByRole('button', { name: 'Confirmar eliminación' }));

    expect(await screen.findByRole('alert')).toBeTruthy();
    expect(screen.getByRole('dialog', { name: 'Confirmar eliminación de talleres' })).toBeTruthy();
    expect(within(dialog).getByLabelText('Seleccionar Danza').checked).toBe(true);
  });

  it('informa si el catálogo está vacío y no permite eliminar sin selección', async () => {
    listarTalleresParaGestion.mockResolvedValue([]);
    render(<EliminarTallerModal onClose={vi.fn()} onDeleted={vi.fn()} />);

    expect(await screen.findByText('No hay talleres para eliminar.')).toBeTruthy();
    expect(screen.queryByRole('button', { name: /Eliminar seleccionados/u })).toBeNull();
  });
});
