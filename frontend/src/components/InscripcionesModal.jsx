import React, { useCallback, useEffect, useState } from 'react';
import { Modal } from './Modal.jsx';
import {
  actualizarInscripcion,
  eliminarInscripcion,
  obtenerInscriptos
} from '../services/inscripcionService.js';

const emailValido = (email) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/u.test(email);

export function InscripcionesModal({ taller, onClose, onChanged }) {
  const [inscriptos, setInscriptos] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');
  const [mensaje, setMensaje] = useState('');
  const [edicion, setEdicion] = useState(null);
  const [baja, setBaja] = useState(null);
  const [errorAccion, setErrorAccion] = useState('');
  const [guardando, setGuardando] = useState(false);

  const cargarInscriptos = useCallback(async () => {
    setCargando(true);
    setError('');
    try {
      const respuesta = await obtenerInscriptos(taller._id);
      setInscriptos(respuesta.inscriptos);
    } catch (cargaError) {
      setError(cargaError.message || 'No se pudieron cargar las inscripciones.');
    } finally {
      setCargando(false);
    }
  }, [taller._id]);

  useEffect(() => {
    cargarInscriptos();
  }, [cargarInscriptos]);

  function comenzarEdicion(inscripto) {
    if (!inscripto._id) return;
    setMensaje('');
    setErrorAccion('');
    setBaja(null);
    setEdicion({
      inscripcionId: inscripto._id,
      nombre: inscripto.nombre,
      email: inscripto.email
    });
  }

  async function guardarEdicion(event) {
    event.preventDefault();
    if (!edicion?.inscripcionId) {
      setErrorAccion('No se puede editar esta inscripción porque no tiene identificador.');
      return;
    }

    const persona = {
      nombre: edicion.nombre.replace(/\s+/gu, ' ').trim(),
      email: edicion.email.trim().toLowerCase()
    };

    if (!persona.nombre || !emailValido(persona.email)) {
      setErrorAccion('Completá el nombre completo y un correo electrónico válido.');
      return;
    }

    setGuardando(true);
    setErrorAccion('');
    try {
      const respuesta = await actualizarInscripcion(taller._id, edicion.inscripcionId, persona);
      setMensaje(respuesta.message || 'Inscripción actualizada correctamente.');
      setEdicion(null);
      await Promise.all([cargarInscriptos(), onChanged?.()]);
    } catch (actualizacionError) {
      setErrorAccion(actualizacionError.message || 'No se pudo actualizar la inscripción.');
    } finally {
      setGuardando(false);
    }
  }

  async function confirmarBaja() {
    if (!baja?._id) {
      setErrorAccion('No se puede dar de baja esta inscripción porque no tiene identificador.');
      return;
    }

    setGuardando(true);
    setErrorAccion('');
    try {
      const respuesta = await eliminarInscripcion(taller._id, baja._id);
      setMensaje(respuesta.message || 'Inscripción cancelada correctamente.');
      setBaja(null);
      await Promise.all([cargarInscriptos(), onChanged?.()]);
    } catch (bajaError) {
      setErrorAccion(bajaError.message || 'No se pudo cancelar la inscripción.');
    } finally {
      setGuardando(false);
    }
  }

  function cerrarEdicion() {
    if (guardando) return;
    setEdicion(null);
    setErrorAccion('');
  }

  function cerrarBaja() {
    if (guardando) return;
    setBaja(null);
    setErrorAccion('');
  }

  return (
    <>
      <Modal title="Personas inscriptas" onClose={onClose} className="roster-modal">
        <p className="modal-workshop-name">{taller.nombre}</p>
        {mensaje && <p className="form-message success" role="status">{mensaje}</p>}
        {error && <p className="form-message error" role="alert">{error}</p>}

        {cargando ? (
          <p role="status">Cargando inscriptos...</p>
        ) : error && inscriptos.length === 0 ? (
          <button className="secondary-button" type="button" onClick={cargarInscriptos}>
            Reintentar
          </button>
        ) : inscriptos.length === 0 ? (
          <p className="empty-state">Todavía no hay personas inscriptas en este taller.</p>
        ) : (
          <div className="table-scroll">
            <table className="roster-table">
              <thead>
                <tr>
                  <th scope="col">Identificador</th>
                  <th scope="col">Nombre completo</th>
                  <th scope="col">Email</th>
                  <th scope="col">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {inscriptos.map((inscripto, index) => (
                  <tr key={inscripto._id || `${taller._id}-legacy-${index}`}>
                    <td>
                      {inscripto._id
                        ? <code className="registration-id">{inscripto._id}</code>
                        : <span className="registration-id">Sin identificador (solo lectura)</span>}
                    </td>
                    <td>{inscripto.nombre}</td>
                    <td>{inscripto.email}</td>
                    <td className="row-actions">
                      <button
                        className="table-action edit-action"
                        type="button"
                        onClick={() => comenzarEdicion(inscripto)}
                        disabled={guardando || !inscripto._id}
                      >
                        Editar
                      </button>
                      <button
                        className="table-action danger-action"
                        type="button"
                        onClick={() => {
                          setErrorAccion('');
                          setEdicion(null);
                          setBaja(inscripto);
                        }}
                        disabled={guardando || !inscripto._id}
                      >
                        Eliminar inscripción
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Modal>

      {edicion && (
        <Modal title="Editar inscripción" onClose={cerrarEdicion} className="action-modal">
          <form className="registration-form modal-form" onSubmit={guardarEdicion}>
            <label htmlFor="edit-full-name">Nombre completo</label>
            <input
              id="edit-full-name"
              value={edicion.nombre}
              onChange={(event) => setEdicion({ ...edicion, nombre: event.target.value })}
              disabled={guardando}
              required
            />
            <label htmlFor="edit-email">Correo electrónico</label>
            <input
              id="edit-email"
              type="email"
              value={edicion.email}
              onChange={(event) => setEdicion({ ...edicion, email: event.target.value })}
              disabled={guardando}
              required
            />
            {errorAccion && <p className="form-message error" role="alert">{errorAccion}</p>}
            <div className="modal-actions">
              <button type="submit" disabled={guardando}>
                {guardando ? 'Guardando...' : 'Guardar cambios'}
              </button>
              <button className="secondary-button" type="button" onClick={cerrarEdicion} disabled={guardando}>
                Cancelar
              </button>
            </div>
          </form>
        </Modal>
      )}

      {baja && (
        <Modal title="Confirmar baja de inscripción" onClose={cerrarBaja} className="action-modal">
          <p className="confirmation-copy">
            ¿Estás seguro de que deseas eliminar la inscripción de {baja.nombre} del taller {taller.nombre}?
          </p>
          {errorAccion && <p className="form-message error" role="alert">{errorAccion}</p>}
          <div className="modal-actions">
            <button className="danger-button" type="button" onClick={confirmarBaja} disabled={guardando}>
              {guardando ? 'Procesando...' : 'Confirmar baja'}
            </button>
            <button className="secondary-button" type="button" onClick={cerrarBaja} disabled={guardando}>
              Cancelar
            </button>
          </div>
        </Modal>
      )}
    </>
  );
}
