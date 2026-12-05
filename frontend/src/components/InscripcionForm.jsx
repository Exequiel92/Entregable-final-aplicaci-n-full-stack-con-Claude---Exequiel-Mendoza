import React, { useState } from 'react';
import { inscribirEnTaller } from '../services/inscripcionService.js';

const emailBasicoValido = (email) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/u.test(email);

export function InscripcionForm({ tallerId, tallerNombre, onSuccess, onCancel }) {
  const [nombre, setNombre] = useState('');
  const [email, setEmail] = useState('');
  const [cargando, setCargando] = useState(false);
  const [mensajeError, setMensajeError] = useState('');
  const [mensajeExito, setMensajeExito] = useState('');

  async function manejarEnvio(event) {
    event.preventDefault();
    setMensajeError('');
    setMensajeExito('');

    const nombreNormalizado = nombre.replace(/\s+/gu, ' ').trim();
    const emailNormalizado = email.trim().toLowerCase();
    if (!nombreNormalizado || !emailBasicoValido(emailNormalizado)) {
      setMensajeError('Ingresá tu nombre completo y un correo electrónico válido.');
      return;
    }

    setCargando(true);
    try {
      const respuesta = await inscribirEnTaller(tallerId, {
        nombre: nombreNormalizado,
        email: emailNormalizado
      });
      setMensajeExito(respuesta.message || 'Inscripción realizada correctamente');
      onSuccess?.(respuesta);
    } catch (error) {
      setMensajeError(error.message || 'No se pudo completar la inscripción. Intentá nuevamente.');
    } finally {
      setCargando(false);
    }
  }

  return (
    <form className="registration-form" onSubmit={manejarEnvio} noValidate>
      <p className="workshop-name">{tallerNombre}</p>
      <label htmlFor="nombre">Nombre completo</label>
      <input
        id="nombre"
        name="nombre"
        type="text"
        autoComplete="name"
        value={nombre}
        onChange={(event) => setNombre(event.target.value)}
        disabled={cargando}
        required
      />

      <label htmlFor="email">Correo electrónico</label>
      <input
        id="email"
        name="email"
        type="email"
        autoComplete="email"
        value={email}
        onChange={(event) => setEmail(event.target.value)}
        disabled={cargando}
        required
      />

      <button type="submit" disabled={cargando}>
        {cargando ? 'Enviando inscripción...' : 'Confirmar inscripción'}
      </button>
      {onCancel && (
        <button className="secondary-button" type="button" onClick={onCancel} disabled={cargando}>
          Cancelar
        </button>
      )}
      {mensajeError && <p className="form-message error" role="alert">{mensajeError}</p>}
      {mensajeExito && <p className="form-message success" role="status">{mensajeExito}</p>}
    </form>
  );
}
