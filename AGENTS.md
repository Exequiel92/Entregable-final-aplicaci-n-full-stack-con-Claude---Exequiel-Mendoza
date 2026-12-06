# AGENTS.md — Sistema de Inscripción a Talleres

## 1. Contexto del proyecto

**Nombre:** Sistema de Inscripción a Talleres.

**Modalidad:** Trabajo final académico.

**Opción elegida:** Opción A — Inscripción a talleres.

**Objetivo:** Desarrollar una aplicación web pública que permita consultar talleres culturales con cupos limitados, inscribir personas y cancelar inscripciones existentes.

La evaluación contempla tanto el funcionamiento de la aplicación como el proceso de desarrollo asistido por inteligencia artificial, incluyendo planificación, prompts, decisiones del desarrollador y revisión del código generado.

**El desarrollador dirige el proyecto y toma las decisiones finales. Codex actúa como asistente de programación.**

## 2. Stack tecnológico obligatorio

Utilizar el stack MERN:

- MongoDB: base de datos.
- Mongoose: modelado y acceso a datos.
- Express: framework del backend.
- React: biblioteca del frontend.
- Node.js: entorno de ejecución.
- Vite: herramienta de desarrollo del frontend.
- npm: gestor de dependencias.

No sustituir estas tecnologías por alternativas.

Cualquier dependencia adicional debe justificarse y contar con autorización previa del desarrollador.

## 3. Estructura del repositorio

El repositorio debe mantener esta estructura:

- `backend/`: servidor, rutas, controladores, servicios, modelos y tests.
- `frontend/`: aplicación React, componentes, servicios y tests.
- `docs/`: documentación técnica y académica.
- `AGENTS.md`: instrucciones para Codex.
- `CLAUDE.md`: documentación de las reglas generales solicitadas en la consigna académica.

El backend debe respetar una arquitectura por capas:

**Routes**

- Definir los endpoints.
- Asociar rutas con controladores y middlewares.

**Controllers**

- Gestionar las solicitudes HTTP.
- Validar los datos de entrada.
- Invocar los servicios.
- Devolver respuestas HTTP.

**Services**

- Implementar la lógica de negocio.
- Ejecutar las operaciones mediante Mongoose.
- Aplicar las reglas de inscripción, cancelación y disponibilidad.

**Models**

- Definir los esquemas y modelos de Mongoose.

No concentrar toda la lógica de negocio en los controladores.

## 4. Modelo de datos

El modelo principal será `Taller`.

Atributos:

- `nombre`: nombre del taller.
- `descripcion`: descripción del taller.
- `cupo`: capacidad máxima de personas inscriptas.
- `inscriptos`: lista de personas con nombre y email.
- `fechaInicio`: fecha de inicio del taller.

Los datos iniciales se cargarán mediante un script Seed.

## 5. Funcionalidades y reglas de negocio

La aplicación debe contemplar seis historias de usuario:

- HU-01: Consultar talleres disponibles.
- HU-02: Inscribirse a un taller.
- HU-03: Evitar inscripciones duplicadas.
- HU-04: Dar de baja una inscripción.
- HU-05: Consultar disponibilidad actualizada.
- HU-06: Recibir información clara ante errores.

### Reglas obligatorias

**Inscripciones:**

- Solo permitir inscripciones en talleres existentes.
- No superar el cupo máximo.
- Permitir la inscripción en el último lugar disponible.
- Rechazar nuevas inscripciones cuando el taller está completo.

**Emails:**

- No permitir inscripciones duplicadas en un mismo taller.
- Comparar emails sin distinguir mayúsculas y minúsculas.
- Normalizar los emails antes de compararlos.
- Permitir que un mismo email se inscriba en talleres diferentes.

**Cancelaciones:**

- Identificar el taller y el email de la persona.
- Eliminar la inscripción correspondiente.
- Liberar exactamente un lugar.
- Responder HTTP 404 si el taller no existe.
- Responder HTTP 404 si la persona no está inscripta.

**Disponibilidad:**

Calcular los lugares disponibles mediante:

`Lugares disponibles = cupo - cantidad de inscriptos`

No almacenar un contador independiente de disponibilidad.

### Concurrencia

Analizar cómo evitar que dos solicitudes simultáneas ocupen el mismo último lugar disponible.

Proponer un mecanismo de actualización atómica compatible con MongoDB y Mongoose, justificando la solución antes de implementarla.

## 6. API REST

La aplicación debe contar con tres endpoints de negocio:

**GET**

- Listar talleres con lugares disponibles.
- Informar los lugares restantes.
- Excluir talleres completos.

**POST**

- Registrar una inscripción.
- Recibir identificador del taller, nombre y email.
- Validar existencia, disponibilidad y duplicación.

**DELETE**

- Cancelar una inscripción.
- Identificar el taller.
- Recibir el email.
- Eliminar la inscripción y liberar el lugar.

No agregar endpoints de negocio adicionales sin autorización.

### Formato uniforme de respuestas

Respuesta exitosa:

```json
{
  "success": true,
  "data": {},
  "message": "Operación realizada correctamente"
}
```

Respuesta de error:

```json
{
  "success": false,
  "error": {
    "code": "ERROR_CODE",
    "message": "Descripción del error"
  }
}
```

### Códigos HTTP

- 200: consulta o cancelación exitosa.
- 201: inscripción creada.
- 400: datos inválidos o incompletos.
- 404: taller o inscripción inexistente.
- 409: inscripción duplicada o taller completo.
- 500: error interno del servidor.

Implementar un manejo centralizado de errores mediante middleware.

No exponer información sensible ni detalles internos del servidor.

## 7. Metodología de trabajo

Codex debe trabajar de manera incremental, respetando las historias de usuario y las tareas técnicas de Trello.

Trello es la única fuente de verdad para los títulos, descripciones, criterios de aceptación e identificadores de las historias y tareas. No duplicar las 48 tarjetas en archivos Markdown. Consultar la tarjeta actual mediante `npm run trello -- show <HU-XX|TASK-XX>` antes de planificar la tarea.

Una vez aprobado el plan y antes de comenzar la implementación, mover la tarjeta mediante `npm run trello -- start <HU-XX|TASK-XX>`. Cuando la implementación termina y sus tests correspondientes pasan, usar `npm run trello -- finish <HU-XX|TASK-XX> --tests-passed` para solicitar revisión. Si hay un impedimento real, usar `npm run trello -- block <HU-XX|TASK-XX>`; esta acción solo admite como origen Backlog, En desarrollo o En revisión.

Codex no debe mover tarjetas a En testing. Solo puede mover una tarjeta a Completadas cuando el desarrollador haya autorizado explícitamente su cierre y se hayan verificado sus criterios de aceptación y pruebas correspondientes. Para ello, usar `npm run trello -- complete <HU-XX|TASK-XX> --tests-passed`, que solo permite la transición En revisión → Completadas y verifica el resultado en Trello. Las tarjetas en Backlog o En desarrollo deben pasar primero por las transiciones existentes de inicio y revisión; no saltar etapas ni usar el cliente REST directamente para eludir estas restricciones. Si el CLI informa un error de sincronización, detener los cambios de estado, informar el error y no afirmar que una tarjeta se movió. Nunca leer ni imprimir el contenido de `backend/.env`, registrar credenciales, ni exponer valores de `TRELLO_API_KEY` o `TRELLO_TOKEN`.

Para cada tarea debe seguir este procedimiento:

1. Analizar los requisitos y criterios de aceptación.
2. Revisar los archivos existentes.
3. Proponer un plan de implementación.
4. Identificar archivos que se crearán o modificarán.
5. Identificar dependencias necesarias.
6. Definir los tests correspondientes.
7. Esperar la aprobación explícita del desarrollador.
8. Implementar únicamente los cambios aprobados.
9. Ejecutar las pruebas correspondientes.
10. Informar los resultados y posibles problemas.

**No comenzar a programar antes de recibir aprobación del plan.**

No avanzar automáticamente hacia otras historias de usuario.

## 8. Gestión de dependencias

- No instalar paquetes sin autorización.
- Antes de proponer una dependencia, explicar su finalidad.
- Identificar dependencias de producción y desarrollo.
- Evitar paquetes redundantes o innecesarios.
- Utilizar npm como gestor de dependencias.

La instalación requiere autorización explícita.

## 9. Testing y metodología TDD

Priorizar Test Driven Development (TDD).

El procedimiento será:

1. Analizar los criterios de aceptación.
2. Definir los casos de prueba.
3. Escribir los tests antes del código de producción.
4. Ejecutar las pruebas.
5. Implementar la funcionalidad.
6. Ejecutar nuevamente las pruebas.
7. Revisar los resultados.

### Tests obligatorios

**Backend:**

- Tests de integración para los tres endpoints.
- Casos borde establecidos en la consigna.
- Códigos HTTP y formatos de respuesta.

**Frontend:**

- Tests de componentes.
- Validaciones de formularios.
- Estados de carga, vacío y error.
- Mensajes de éxito y error.

### Reglas

- Nunca modificar tests únicamente para conseguir que pasen.
- No eliminar pruebas porque revelen errores.
- Si un test parece incorrecto, explicar el problema antes de proponer cambios.
- No afirmar que los tests pasan sin ejecutarlos.
- Informar los resultados reales.

## 10. Seguridad y variables de entorno

- No incorporar contraseñas, claves ni tokens al código.
- Utilizar variables de entorno.
- Excluir los archivos `.env` mediante `.gitignore`.
- Incorporar un archivo `.env.example`.
- No publicar credenciales en GitHub.
- No incluir información sensible en documentación ni capturas.

Las variables necesarias deben documentarse para desarrollo local y producción.

## 11. Frontend

Desarrollar la interfaz con React y Vite.

La comunicación con el backend debe realizarse mediante una capa independiente de servicios.

Los componentes visuales no deben contener directamente la lógica de comunicación HTTP.

La interfaz debe contemplar:

- Listado de talleres disponibles.
- Formulario de inscripción.
- Interfaz de cancelación.
- Indicadores de carga.
- Estado vacío.
- Mensajes de éxito.
- Mensajes de error.

La aplicación será pública y no tendrá autenticación.

## 12. Inicialización de datos

Crear un script Seed para cargar talleres iniciales en MongoDB.

Debe:

- Crear talleres de ejemplo.
- Respetar el modelo de datos.
- Inicializar los talleres sin inscriptos.
- Poder ejecutarse mediante un comando npm.
- Evitar duplicaciones innecesarias al ejecutarse más de una vez.

## 13. Documentación obligatoria

El proyecto debe incluir:

**README.md**

- Objetivo y opción elegida.
- Tecnologías utilizadas.
- Estructura del proyecto.
- Instalación y ejecución local.
- Variables de entorno.
- Ejecución de tests.

**docs/api.md**

- Los tres endpoints.
- Métodos HTTP.
- Parámetros.
- Ejemplos de solicitudes y respuestas.
- Códigos HTTP y errores.

**docs/prompts.md**

- Prompts principales utilizados.
- Orden cronológico.
- Decisiones y modificaciones realizadas.
- Al menos un prompt elaborado con ayuda de una IA, documentando objetivo, contexto, restricciones, formato y criterio de terminado.

**docs/reflexion.md**

- Entre 15 y 25 líneas.
- Decisiones tomadas por el desarrollador y por la IA.
- Errores detectados y cómo se corrigieron.
- Prompt más efectivo.
- Aspectos que se modificarían al comenzar nuevamente.

La documentación debe reflejar el proceso real. No inventar prompts, resultados ni experiencias.

## 14. Revisión y comunicación

Al finalizar cada tarea, informar:

- Archivos creados.
- Archivos modificados.
- Cambios realizados.
- Tests ejecutados.
- Resultados obtenidos.
- Problemas detectados.
- Decisiones pendientes de aprobación.

Explicar las decisiones técnicas importantes de manera clara y concisa.

No realizar modificaciones fuera del alcance autorizado.

## 15. Regla principal

El desarrollador mantiene el control del proyecto.

Codex debe actuar como asistente de programación, no como responsable autónomo del desarrollo.

Cada implementación debe estar justificada, probada y revisada.

El objetivo no es solamente obtener una aplicación funcional, sino demostrar un proceso de desarrollo organizado, consciente y correctamente asistido por inteligencia artificial.
