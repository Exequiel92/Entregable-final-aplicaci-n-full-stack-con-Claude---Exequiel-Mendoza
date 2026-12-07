import React, { useEffect, useMemo, useState } from 'react';
import { Modal } from './Modal.jsx';
import { crearTaller, listarTalleresParaGestion } from '../services/inscripcionService.js';
import { fechaCalendarioArgentina, fechaInicioEnRango, sumarCincoAniosCalendario } from '../utils/fechaTaller.js';
import { normalizarNombreTaller } from '../utils/nombreTaller.js';

export function CrearTallerModal({ onClose, onCreated }) {
  const [nombre, setNombre] = useState('');
  const [descripcion, setDescripcion] = useState('');
  const [cupo, setCupo] = useState('');
  const [fechaInicio, setFechaInicio] = useState('');
  const [error, setError] = useState('');
  const [guardando, setGuardando] = useState(false);
  const [talleres, setTalleres] = useState([]);
  const [cargandoCatalogo, setCargandoCatalogo] = useState(true);
  const [errorCatalogo, setErrorCatalogo] = useState('');
  const hoy = fechaCalendarioArgentina();
  const limiteFecha = sumarCincoAniosCalendario(hoy);
  const nombreNormalizado = normalizarNombreTaller(nombre);
  const nombreDuplicado = useMemo(() => (
    nombreNormalizado !== ''
    && talleres.some((taller) => normalizarNombreTaller(taller.nombre) === nombreNormalizado)
  ), [nombreNormalizado, talleres]);

  useEffect(() => {
    let activo = true;
    listarTalleresParaGestion()
      .then((catalogo) => {
        if (activo) setTalleres(catalogo);
      })
      .catch((errorCarga) => {
        if (activo) setErrorCatalogo(errorCarga.message || 'No se pudo cargar el catálogo de talleres.');
      })
      .finally(() => {
        if (activo) setCargandoCatalogo(false);
      });

    return () => {
      activo = false;
    };
  }, []);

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
    ) {
      setError('Completá todos los campos e ingresá un cupo entero positivo.');
      return;
    }
    if (nombreDuplicado) {
      setError('Ya existe un taller con ese nombre.');
      return;
    }
    if (!fechaInicioEnRango(fechaInicio)) {
      setError('La fecha de inicio debe estar entre hoy y los próximos cinco años.');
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
        {cargandoCatalogo && <p className="selection-note" role="status">Cargando talleres para validar el nombre...</p>}
        {errorCatalogo && <p className="form-message error" role="status">{errorCatalogo}</p>}
        <label htmlFor="workshop-name">Nombre</label>
        <input
          id="workshop-name"
          value={nombre}
          onChange={(event) => {
            setNombre(event.target.value);
            setError('');
          }}
          disabled={guardando}
          required
          aria-invalid={nombreDuplicado}
        />
        {nombreDuplicado && (
          <p className="form-message error" role="alert">Ya existe un taller con ese nombre.</p>
        )}
        <label htmlFor="workshop-description">Descripción</label>
        <input
          id="workshop-description"
          value={descripcion}
          onChange={(event) => {
            setDescripcion(event.target.value);
            setError('');
          }}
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
          onChange={(event) => {
            setCupo(event.target.value);
            setError('');
          }}
          disabled={guardando}
          required
        />
        <label htmlFor="workshop-start-date">Fecha de inicio</label>
        <input
          id="workshop-start-date"
          type="date"
          value={fechaInicio}
          onChange={(event) => {
            setFechaInicio(event.target.value);
            setError('');
          }}
          min={hoy}
          max={limiteFecha}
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
