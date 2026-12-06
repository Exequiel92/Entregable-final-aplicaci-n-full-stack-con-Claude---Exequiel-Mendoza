Plan inicial de implementación – HU-01

Historia de usuario: HU-01 – Consulta de talleres disponibles
Herramienta: OpenAI Codex
Documento: Plan de implementación inicial

Este documento conserva la propuesta inicial de planificación presentada por Codex antes de comenzar la implementación de HU-01. Incluye el análisis, la arquitectura propuesta, la estructura de archivos, las dependencias, la estrategia de testing, el orden de trabajo, las decisiones técnicas pendientes de aprobación y los criterios de terminado.

---

Plan propuesto:

**1. Análisis**

HU-01 se resolverá con una consulta de solo lectura que obtenga los talleres con lugares disponibles y calcule los lugares restantes a partir de `cupo - cantidad de inscriptos`. Los talleres completos no se incluirán. Si no hay talleres disponibles, el endpoint responderá exitosamente con una lista vacía. Ante errores, usará el formato uniforme definido en `AGENTS.md`.

**2. Arquitectura**

- **Models:** define el esquema Mongoose `Taller` y sus atributos: `nombre`, `descripcion`, `cupo`, `inscriptos` y `fechaInicio`.
- **Services:** consulta los talleres y calcula la disponibilidad; concentra el acceso a Mongoose y la lógica de esta historia.
- **Controllers:** invoca el servicio y devuelve el código HTTP y la respuesta uniforme.
- **Routes:** define el endpoint GET y lo asocia con el controlador y el manejo centralizado de errores.

**3. Estructura de archivos**

El directorio `backend/` no contiene archivos actualmente. Propongo crear, como mínimo:

- `backend/src/models/Taller.js`
- `backend/src/services/tallerService.js`
- `backend/src/controllers/tallerController.js`
- `backend/src/routes/tallerRoutes.js`
- `backend/src/middlewares/errorHandler.js`
- `backend/src/app.js`
- `backend/tests/integration/talleres.test.js`

El punto de montaje de la ruta y la configuración de la conexión a MongoDB deben definirse al revisar o establecer la estructura de arranque del backend. No propongo un endpoint de salud ni otros endpoints de negocio.

**4. Dependencias**

- **Producción:** `express` para la API y `mongoose` para el modelo y las consultas. `node` y `npm` forman parte del stack, no son paquetes adicionales.
- **Desarrollo y pruebas:** no se puede determinar aún un conjunto mínimo sin elegir la estrategia de integración. Si se usa una base MongoDB de pruebas local, no se necesitaría un paquete de base en memoria; si se decide usar uno, debe justificarse y aprobarse antes de instalarlo. La herramienta de pruebas también depende de lo que ya esté configurado en el proyecto.

No instalé paquetes. Antes de implementar conviene revisar `package.json` y la configuración disponible.

**5. Testing**

Los tests de integración deberían cubrir:

- Respuesta 200 con talleres disponibles y los campos requeridos, incluida la cantidad correcta de lugares restantes.
- Exclusión de talleres completos.
- Respuesta 200 con `data` como lista vacía cuando no hay talleres disponibles.
- Respuesta de error con el formato uniforme ante un fallo de consulta.
- Código HTTP y forma de la respuesta tanto para éxito como para error.

**6. Orden de trabajo**

1. **TASK-01:** acordar el esquema de `Taller`, incluidos tipos y validaciones; escribir primero los tests que dependan del modelo.
2. **TASK-02:** definir y probar el servicio de consulta, que debe obtener datos mediante Mongoose y calcular la disponibilidad sin guardarla como contador.
3. **TASK-03:** conectar ruta y controlador, aplicar el middleware centralizado y completar los tests de integración del GET.

La implementación se detendrá al completar HU-01; no avanzaré a otras historias.

**7. Decisiones técnicas**

Requieren aprobación:

- **Contrato del GET:** propongo `GET /api/talleres`, con respuesta exitosa `data` como lista de objetos que incluya `nombre`, `descripcion`, `fechaInicio` y `lugaresDisponibles`. Esto permite al frontend interpretar directamente el resultado vacío y evita exponer `inscriptos` si HU-01 no lo requiere.
- **Filtrado y cálculo:** propongo una agregación de MongoDB que calcule los lugares disponibles y filtre los talleres con resultado mayor que cero. Mantiene la disponibilidad derivada de los inscriptos y realiza ambas operaciones en la consulta. Una lectura concurrente puede reflejar el estado observado al ejecutarse la consulta; la protección de cupos ante inscripciones simultáneas corresponde a las historias de inscripción y no se implementa en HU-01.
- **Errores:** propongo responder HTTP 500 con `success: false` y un código y mensaje genéricos, sin detalles internos. El middleware centralizado cubriría errores inesperados.
- **Pruebas y dependencias:** se debe confirmar la estrategia de MongoDB para integración y el framework de pruebas luego de inspeccionar la configuración existente; así se evita agregar dependencias innecesarias.

**8. Criterios de terminado**

HU-01 estará implementada cuando el GET:

- Devuelva solo talleres con disponibilidad positiva y calcule correctamente los lugares restantes.
- Incluya los campos acordados y excluya los talleres completos.
- Responda con éxito y lista vacía cuando no haya talleres disponibles.
- Use el formato uniforme de éxito y error, con errores internos gestionados centralmente.
- Tenga tests de integración para esos comportamientos y códigos HTTP, ejecutados y con resultados informados.

No creé ni modifiqué archivos, no escribí código y no instalé dependencias. Quedo a la espera de tu aprobación del plan; las decisiones técnicas señaladas quedan pendientes de aprobación explícita.

---

Observación:La propuesta fue presentada antes de iniciar la implementación. En ese momento, Codex indicó que no había creado ni modificado archivos, escrito código ni instalado dependencias, y que esperaba la aprobación del plan para continuar.
