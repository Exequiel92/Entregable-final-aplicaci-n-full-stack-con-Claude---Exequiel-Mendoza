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
  const [emailEditando, setEmailEditando] = useState('');
  const [confirmandoBaja, setConfirmandoBaja] = useState('');
  const [datosEdicion, setDatosEdicion] = useState({ nombre: '', email: '' });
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
    setMensaje('');
    setError('');
    setConfirmandoBaja('');
    setEmailEditando(inscripto.email);
    setDatosEdicion({
      nombre: inscripto.nombre,
      email: inscripto.email
    });
  }

  async function guardarEdicion(event) {
    event.preventDefault();
    const persona = {
      nombre: datosEdicion.nombre.replace(/\s+/gu, ' ').trim(),
      email: datosEdicion.email.trim().toLowerCase()
    };

    if (!persona.nombre || !emailValido(persona.email)) {
      setError('Completá el nombre completo y un correo electrónico válido.');
      return;
    }

    setGuardando(true);
    setError('');
    try {
      const respuesta = await actualizarInscripcion(taller._id, emailEditando, persona);
      setMensaje(respuesta.message || 'Inscripción actualizada correctamente.');
      setEmailEditando('');
      await Promise.all([cargarInscriptos(), onChanged?.()]);
    } catch (actualizacionError) {
      setError(actualizacionError.message || 'No se pudo actualizar la inscripción.');
    } finally {
      setGuardando(false);
    }
  }

  async function confirmarBaja(email) {
    setGuardando(true);
    setError('');
    try {
      const respuesta = await eliminarInscripcion(taller._id, email);
      setMensaje(respuesta.message || 'Inscripción cancelada correctamente.');
      setConfirmandoBaja('');
      await Promise.all([cargarInscriptos(), onChanged?.()]);
    } catch (bajaError) {
      setError(bajaError.message || 'No se pudo cancelar la inscripción.');
    } finally {
      setGuardando(false);
    }
  }

  return (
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
                <th scope="col">Nombre completo</th>
                <th scope="col">Email</th>
                <th scope="col">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {inscriptos.map((inscripto) => (
                <React.Fragment key={inscripto.email}>
                  <tr>
                    <td>{inscripto.nombre}</td>
                    <td>{inscripto.email}</td>
                    <td className="row-actions">
                      <button
                        className="table-action"
                        type="button"
                        onClick={() => comenzarEdicion(inscripto)}
                        disabled={guardando}
                      >
                        Editar
                      </button>
                      <button
                        className="table-action danger-action"
                        type="button"
                        onClick={() => {
                          setError('');
                          setConfirmandoBaja(inscripto.email);
                          setEmailEditando('');
                        }}
                        disabled={guardando}
                      >
                        Eliminar inscripción
                      </button>
                    </td>
                  </tr>
                  {emailEditando === inscripto.email && (
                    <tr className="edit-row">
                      <td colSpan="3">
                        <form className="edit-inscription-form" onSubmit={guardarEdicion}>
                          <label>
                            Nombre completo
                            <input
                              value={datosEdicion.nombre}
                              onChange={(event) => setDatosEdicion({ ...datosEdicion, nombre: event.target.value })}
                              disabled={guardando}
                              required
                            />
                          </label>
                          <label>
                            Correo electrónico
                            <input
                              type="email"
                              value={datosEdicion.email}
                              onChange={(event) => setDatosEdicion({ ...datosEdicion, email: event.target.value })}
                              disabled={guardando}
                              required
                            />
                          </label>
                          <div className="edit-actions">
                            <button type="submit" disabled={guardando}>
                              {guardando ? 'Guardando...' : 'Guardar cambios'}
                            </button>
                            <button className="secondary-button" type="button" onClick={() => setEmailEditando('')}>
                              Cancelar edición
                            </button>
                          </div>
                        </form>
                      </td>
                    </tr>
                  )}
                  {confirmandoBaja === inscripto.email && (
                    <tr className="confirm-row">
                      <td colSpan="3">
                        <p>¿Confirmás la baja de {inscripto.nombre}?</p>
                        <button type="button" className="danger-button" disabled={guardando} onClick={() => confirmarBaja(inscripto.email)}>
                          {guardando ? 'Procesando...' : 'Confirmar baja'}
                        </button>
                        <button type="button" className="secondary-button" disabled={guardando} onClick={() => setConfirmandoBaja('')}>
                          Cancelar
                        </button>
                      </td>
                    </tr>
                  )}
                </React.Fragment>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Modal>
  );
}
