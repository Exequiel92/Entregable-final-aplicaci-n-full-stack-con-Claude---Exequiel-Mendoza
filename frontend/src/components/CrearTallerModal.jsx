import React, { useState } from 'react';
import { Modal } from './Modal.jsx';
import { crearTaller } from '../services/inscripcionService.js';

export function CrearTallerModal({ onClose, onCreated }) {
  const [nombre, setNombre] = useState('');
  const [descripcion, setDescripcion] = useState('');
  const [cupo, setCupo] = useState('');
  const [fechaInicio, setFechaInicio] = useState('');
  const [error, setError] = useState('');
  const [guardando, setGuardando] = useState(false);

  async function guardarTaller(event) {
    event.preventDefault();
    const taller = {
      nombre: nombre.replace(/\s+/gu, ' ').trim(),
      descripcion: descripcion.replace(/\s+/gu, ' ').trim(),
      cupo: Number(cupo),
      fechaInicio
    };

    if (
      !taller.nombre
      || !taller.descripcion
      || !Number.isInteger(taller.cupo)
      || taller.cupo < 1
      || !fechaInicio
      || Number.isNaN(new Date(fechaInicio).getTime())
    ) {
      setError('Completá todos los campos e ingresá un cupo entero positivo.');
      return;
    }

    setGuardando(true);
    setError('');
    try {
      const respuesta = await crearTaller(taller);
      await onCreated(respuesta);
      onClose();
    } catch (errorCreacion) {
      setError(errorCreacion.message || 'No se pudo crear el taller.');
    } finally {
      setGuardando(false);
    }
  }

  function cerrarModal() {
    if (!guardando) onClose();
  }

  return (
    <Modal title="Crear taller" onClose={cerrarModal} className="action-modal">
      <form className="registration-form modal-form" onSubmit={guardarTaller}>
        <label htmlFor="workshop-name">Nombre</label>
        <input
          id="workshop-name"
          value={nombre}
          onChange={(event) => setNombre(event.target.value)}
          disabled={guardando}
          required
        />
        <label htmlFor="workshop-description">Descripción</label>
        <input
          id="workshop-description"
          value={descripcion}
          onChange={(event) => setDescripcion(event.target.value)}
          disabled={guardando}
          required
        />
        <label htmlFor="workshop-capacity">Cupo</label>
        <input
          id="workshop-capacity"
          type="number"
          min="1"
          step="1"
          value={cupo}
          onChange={(event) => setCupo(event.target.value)}
          disabled={guardando}
          required
        />
        <label htmlFor="workshop-start-date">Fecha de inicio</label>
        <input
          id="workshop-start-date"
          type="date"
          value={fechaInicio}
          onChange={(event) => setFechaInicio(event.target.value)}
          disabled={guardando}
          required
        />
        {error && <p className="form-message error" role="alert">{error}</p>}
        <div className="modal-actions">
          <button type="submit" disabled={guardando}>
            {guardando ? 'Creando...' : 'Crear taller'}
          </button>
          <button className="secondary-button" type="button" onClick={cerrarModal} disabled={guardando}>
            Cancelar
          </button>
        </div>
      </form>
    </Modal>
  );
}
