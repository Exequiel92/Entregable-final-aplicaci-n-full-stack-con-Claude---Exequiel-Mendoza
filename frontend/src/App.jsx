import React, { useCallback, useEffect, useState } from 'react';
import { CrearTallerModal } from './components/CrearTallerModal.jsx';
import { EliminarTallerModal } from './components/EliminarTallerModal.jsx';
import { InscripcionForm } from './components/InscripcionForm.jsx';
import { InscripcionesModal } from './components/InscripcionesModal.jsx';
import { Modal } from './components/Modal.jsx';
import { listarTalleresDisponibles } from './services/inscripcionService.js';
import { normalizarNombreTaller } from './utils/nombreTaller.js';

const comparadorTalleres = new Intl.Collator('es-AR', {
  sensitivity: 'accent',
  numeric: true
});

const fechaEnEspanol = (fecha) => {
  const valor = new Date(fecha);
  if (Number.isNaN(valor.getTime())) return 'Fecha a confirmar';
  return new Intl.DateTimeFormat('es-AR', {
    dateStyle: 'long',
    timeZone: 'UTC'
  }).format(valor);
};

export function App() {
  const [talleres, setTalleres] = useState([]);
  const [busquedaTaller, setBusquedaTaller] = useState('');
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');
  const [modalInscripcion, setModalInscripcion] = useState(null);
  const [modalCrearTaller, setModalCrearTaller] = useState(false);
  const [modalEliminarTalleres, setModalEliminarTalleres] = useState(false);
  const [modalInscriptos, setModalInscriptos] = useState(null);
  const [mensajeExito, setMensajeExito] = useState('');
  const talleresOrdenados = [...talleres].sort((tallerA, tallerB) => (
    comparadorTalleres.compare(tallerA.nombre, tallerB.nombre)
  ));
  const consultaNormalizada = normalizarNombreTaller(busquedaTaller);
  const talleresFiltrados = talleresOrdenados.filter((taller) => (
    normalizarNombreTaller(taller.nombre).includes(consultaNormalizada)
  ));

  const cargarTalleres = useCallback(async () => {
    setCargando(true);
    setError('');
    try {
      const disponibles = await listarTalleresDisponibles();
      setTalleres(disponibles);
    } catch (cargaError) {
      setError(cargaError.message || 'No se pudieron cargar los talleres.');
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    cargarTalleres();
  }, [cargarTalleres]);

  async function manejarInscripcionExitosa(respuesta) {
    setMensajeExito(respuesta.message || 'Inscripción realizada correctamente.');
    setModalInscripcion(null);
    await cargarTalleres();
  }

  async function manejarTallerCreado(respuesta) {
    setMensajeExito(respuesta.message || 'Taller creado correctamente.');
    await cargarTalleres();
  }

  async function manejarTalleresEliminados(respuesta) {
    setMensajeExito(respuesta.message || 'Talleres eliminados correctamente.');
    await cargarTalleres();
  }

  return (
    <main className="page-shell">
      <section className="registration-card" aria-labelledby="page-title">
        <p className="eyebrow">Centro cultural</p>
        <h1 id="page-title">Inscripción a talleres</h1>
        <p className="intro">Elegí una actividad y reservá tu lugar.</p>

        {mensajeExito && <p className="form-message success" role="status">{mensajeExito}</p>}

        <section className="workshops-section" aria-labelledby="workshops-title">
          <div className="section-heading">
            <div>
              <p className="eyebrow">Programación</p>
              <h2 id="workshops-title">Talleres disponibles</h2>
            </div>
            <div className="section-heading-actions">
              {!cargando && talleres.length > 0 && (
                <span className="availability-count">{talleres.length} actividades</span>
              )}
              <button
                className="create-workshop-button"
                type="button"
                onClick={() => {
                  setMensajeExito('');
                  setModalCrearTaller(true);
                }}
              >
                Crear taller
              </button>
              <button
                className="delete-workshops-button"
                type="button"
                onClick={() => {
                  setMensajeExito('');
                  setModalEliminarTalleres(true);
                }}
              >
                Eliminar talleres
              </button>
            </div>
          </div>

          <div className="workshop-search">
            <label htmlFor="workshop-search">Buscar taller por nombre</label>
            <input
              id="workshop-search"
              type="search"
              value={busquedaTaller}
              onChange={(event) => setBusquedaTaller(event.target.value)}
              placeholder="Buscar taller por nombre..."
            />
          </div>

          {cargando ? (
            <p className="selection-note" role="status">Cargando talleres...</p>
          ) : error ? (
            <div className="empty-state error-state" role="alert">
              <p>{error}</p>
              <button className="secondary-button" type="button" onClick={cargarTalleres}>
                Reintentar
              </button>
            </div>
          ) : talleres.length === 0 ? (
            <p className="empty-state">En este momento no hay talleres con lugares disponibles.</p>
          ) : talleresFiltrados.length === 0 ? (
            <p className="empty-state">No se encontraron talleres que coincidan con tu búsqueda</p>
          ) : (
            <ul className="workshop-list">
              {talleresFiltrados.map((taller) => {
                const lugares = Number(taller.lugaresDisponibles);
                const sinCupo = !Number.isFinite(lugares) || lugares <= 0;
                const cantidadInscriptos = Number(taller.cantidadInscriptos);
                const totalInscriptos = Number.isFinite(cantidadInscriptos) ? cantidadInscriptos : 0;
                return (
                  <li className="workshop-item" key={taller._id}>
                    <div className="workshop-details">
                      <h3>{taller.nombre}</h3>
                      <p className="workshop-description">{taller.descripcion}</p>
                      <div className="workshop-meta">
                        <span>Inicio: {fechaEnEspanol(taller.fechaInicio)}</span>
                      </div>
                      <p className="workshop-availability">
                        <span>{totalInscriptos} {totalInscriptos === 1 ? 'persona inscripta' : 'personas inscriptas'}</span>
                        <span className="availability-divider" aria-hidden="true">|</span>
                        <span className={sinCupo ? 'no-spots' : 'spots'}>
                          {sinCupo ? 'Sin lugares' : `${lugares} ${lugares === 1 ? 'lugar disponible' : 'lugares disponibles'}`}
                        </span>
                      </p>
                    </div>
                    <div className="workshop-actions">
                      <button
                        className="select-button"
                        type="button"
                        disabled={sinCupo}
                        onClick={() => {
                          setMensajeExito('');
                          setModalInscripcion(taller);
                        }}
                      >
                        Inscribirme
                      </button>
                      <button
                        className="roster-button"
                        type="button"
                        onClick={() => setModalInscriptos(taller)}
                      >
                        Ver inscriptos
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

      </section>
      {modalInscripcion && (
        <Modal title="Inscripción al taller" onClose={() => setModalInscripcion(null)}>
          <InscripcionForm
            key={modalInscripcion._id}
            tallerId={modalInscripcion._id}
            tallerNombre={modalInscripcion.nombre}
            onSuccess={manejarInscripcionExitosa}
            onCancel={() => setModalInscripcion(null)}
          />
        </Modal>
      )}
      {modalCrearTaller && (
        <CrearTallerModal
          onClose={() => setModalCrearTaller(false)}
          onCreated={manejarTallerCreado}
        />
      )}
      {modalEliminarTalleres && (
        <EliminarTallerModal
          onClose={() => setModalEliminarTalleres(false)}
          onDeleted={manejarTalleresEliminados}
        />
      )}
      {modalInscriptos && (
        <InscripcionesModal
          taller={modalInscriptos}
          onClose={() => setModalInscriptos(null)}
          onChanged={cargarTalleres}
        />
      )}
    </main>
  );
}
