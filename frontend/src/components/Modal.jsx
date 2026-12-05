import React, { useEffect, useId, useRef } from 'react';
import { createPortal } from 'react-dom';

const estadoInerteOriginal = new Map();
let overflowOriginal = null;

function sincronizarInteraccionModal() {
  const raices = [...document.querySelectorAll('[data-modal-root]')];
  const modalSuperior = raices.at(-1) || null;

  if (modalSuperior) {
    if (overflowOriginal === null) overflowOriginal = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    for (const elemento of document.body.children) {
      if (!estadoInerteOriginal.has(elemento)) {
        estadoInerteOriginal.set(elemento, elemento.inert);
      }
      elemento.inert = elemento !== modalSuperior;
    }
    return;
  }

  for (const [elemento, eraInerte] of estadoInerteOriginal) {
    elemento.inert = eraInerte;
  }
  estadoInerteOriginal.clear();

  if (overflowOriginal !== null) {
    document.body.style.overflow = overflowOriginal;
    overflowOriginal = null;
  }
}

export function Modal({ title, children, onClose, className = '' }) {
  const rootRef = useRef(null);
  const titleId = useId();

  useEffect(() => {
    function manejarEscape(event) {
      const modales = document.querySelectorAll('[data-modal-root]');
      const modalSuperior = modales[modales.length - 1];
      if (event.key === 'Escape' && modalSuperior === rootRef.current) {
        event.preventDefault();
        event.stopImmediatePropagation();
        onClose();
      }
    }

    document.addEventListener('keydown', manejarEscape);
    sincronizarInteraccionModal();
    return () => {
      document.removeEventListener('keydown', manejarEscape);
      queueMicrotask(sincronizarInteraccionModal);
    };
  }, [onClose]);

  return createPortal((
    <div
      ref={rootRef}
      className="modal-backdrop"
      data-modal-root
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        className={`modal-panel ${className}`.trim()}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onMouseDown={(event) => event.stopPropagation()}
      >
        <header className="modal-header">
          <h2 id={titleId}>{title}</h2>
          <button className="modal-close" type="button" aria-label="Cerrar" onClick={onClose}>
            ×
          </button>
        </header>
        {children}
      </section>
    </div>
  ), document.body);
}
