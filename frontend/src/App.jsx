import React from 'react';
import { InscripcionForm } from './components/InscripcionForm.jsx';

export function App({ tallerSeleccionado }) {
  return (
    <main className="page-shell">
      <section className="registration-card" aria-labelledby="page-title">
        <p className="eyebrow">Centro cultural</p>
        <h1 id="page-title">Inscripción a talleres</h1>
        {tallerSeleccionado ? (
          <InscripcionForm
            tallerId={tallerSeleccionado._id}
            tallerNombre={tallerSeleccionado.nombre}
          />
        ) : (
          <p className="selection-note">
            El formulario se habilitará cuando se integre la selección de un taller.
          </p>
        )}
      </section>
    </main>
  );
}
