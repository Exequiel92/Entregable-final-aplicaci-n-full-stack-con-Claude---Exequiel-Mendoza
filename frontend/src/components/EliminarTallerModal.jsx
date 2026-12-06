import React, { useEffect, useMemo, useState } from 'react';
import { Modal } from './Modal.jsx';
import { eliminarTalleres, listarTalleresParaGestion } from '../services/inscripcionService.js';

export function EliminarTallerModal({ onClose, onDeleted }) {
  const [talleres, setTalleres] = useState([]);
  const [seleccionados, setSeleccionados] = useState(() => new Set());
  const [confirmacionAbierta, setConfirmacionAbierta] = useState(false);
  const [cargando, setCargando] = useState(true);
  const [eliminando, setEliminando] = useState(false);
  const [error, setError] = useState('');
  const [intentosCarga, setIntentosCarga] = useState(0);

  const talleresSeleccionados = useMemo(
    () => talleres.filter(({ _id }) => seleccionados.has(_id)),
    [seleccionados, talleres]
  );
  const idsSeleccionados = talleresSeleccionados.map(({ _id }) => _id);

  useEffect(() => {
    let activo = true;
    setCargando(true);
    setError('');
    listarTalleresParaGestion()
      .then((catalogo) => {
        if (activo) setTalleres(catalogo);
      })
      .catch((errorCarga) => {
        if (activo) setError(errorCarga.message || 'No se pudo cargar el catálogo de talleres.');
      })
      .finally(() => {
        if (activo) setCargando(false);
      });

    return () => {
      activo = false;
    };
  }, [intentosCarga]);

  function cambiarSeleccion(id) {
    setSeleccionados((actuales) => {
      const nuevos = new Set(actuales);
      if (nuevos.has(id)) nuevos.delete(id);
      else nuevos.add(id);
      return nuevos;
    });
  }

  async function confirmarEliminacion() {
    setEliminando(true);
    setError('');
    try {
      const respuesta = await eliminarTalleres(idsSeleccionados);
      await onDeleted(respuesta);
      onClose();
    } catch (errorEliminacion) {
      setError(errorEliminacion.message || 'No se pudieron eliminar los talleres.');
    } finally {
      setEliminando(false);
    }
  }

  function cerrarModal() {
    if (!eliminando) onClose();
  }

  return (
    <Modal title="Eliminar talleres" onClose={cerrarModal} className="action-modal">
      {cargando ? (
        <p className="selection-note" role="status">Cargando talleres...</p>
      ) : error && talleres.length === 0 ? (
        <>
          <p className="form-message error" role="alert">{error}</p>
          <div className="modal-actions">
            <button type="button" className="secondary-button" onClick={() => setIntentosCarga((valor) => valor + 1)}>
              Reintentar
            </button>
            <button type="button" onClick={cerrarModal}>Cerrar</button>
          </div>
        </>
      ) : talleres.length === 0 ? (
        <>
          <p className="empty-state">No hay talleres para eliminar.</p>
          <div className="modal-actions">
            <button type="button" className="secondary-button" onClick={cerrarModal}>Cerrar</button>
          </div>
        </>
      ) : (
        <>
          <p className="confirmation-copy">Seleccioná uno o varios talleres. También se eliminarán sus inscripciones.</p>
          <ul className="workshop-deletion-list">
            {talleres.map((taller) => (
              <li key={taller._id}>
                <label>
                  <input
                    type="checkbox"
                    aria-label={`Seleccionar ${taller.nombre}`}
                    checked={seleccionados.has(taller._id)}
                    disabled={eliminando}
                    onChange={() => cambiarSeleccion(taller._id)}
                  />
                  <span>
                    <strong>{taller.nombre}</strong>
                    <small>
                      {taller.cantidadInscriptos} {taller.cantidadInscriptos === 1 ? 'persona inscripta' : 'personas inscriptas'}
                      {' · '}
                      {taller.lugaresDisponibles} {taller.lugaresDisponibles === 1 ? 'lugar disponible' : 'lugares disponibles'}
                    </small>
                  </span>
                </label>
              </li>
            ))}
          </ul>
          {error && !confirmacionAbierta && <p className="form-message error" role="alert">{error}</p>}
          <div className="modal-actions">
            <button
              type="button"
              className="danger-button"
              disabled={eliminando || idsSeleccionados.length === 0}
              onClick={() => {
                setError('');
                setConfirmacionAbierta(true);
              }}
            >
              Eliminar seleccionados ({idsSeleccionados.length})
            </button>
            <button type="button" className="secondary-button" onClick={cerrarModal} disabled={eliminando}>
              Cancelar
            </button>
          </div>
        </>
      )}
      {confirmacionAbierta && (
        <Modal
          title="Confirmar eliminación de talleres"
          onClose={() => {
            if (!eliminando) setConfirmacionAbierta(false);
          }}
          className="action-modal"
        >
          <p className="confirmation-copy">
            ¿Eliminar {talleresSeleccionados.length === 1 ? 'este taller' : 'estos talleres'} y todas sus inscripciones?
            {' '}
            {talleresSeleccionados.map(({ nombre }) => nombre).join(', ')}.
            {' '}Esta acción no se puede deshacer.
          </p>
          {error && <p className="form-message error" role="alert">{error}</p>}
          <div className="modal-actions">
            <button type="button" className="danger-button" onClick={confirmarEliminacion} disabled={eliminando}>
              {eliminando ? 'Eliminando...' : 'Confirmar eliminación'}
            </button>
            <button
              type="button"
              className="secondary-button"
              onClick={() => setConfirmacionAbierta(false)}
              disabled={eliminando}
            >
              Cancelar
            </button>
          </div>
        </Modal>
      )}
    </Modal>
  );
}
