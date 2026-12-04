# CLAUDE.md — Guías de desarrollo para Sistema de Inscripción a Talleres

Este documento establece las instrucciones, reglas de trabajo, convenciones técnicas y criterios de desarrollo que deben respetarse durante la construcción de la aplicación **Sistema de Inscripción a Talleres (Opción A)**.

El proyecto forma parte de un trabajo final académico. Se evalúa tanto el funcionamiento de la aplicación como el proceso de desarrollo asistido por inteligencia artificial, incluyendo la planificación, los prompts utilizados, las decisiones del desarrollador y la revisión del código generado.

**El desarrollador dirige el proyecto y toma las decisiones finales. Claude actúa como asistente de programación.**

---

## 1. Información general del proyecto

**Nombre:** Sistema de Inscripción a Talleres.

**Objetivo:** Desarrollar una aplicación web pública que permita consultar talleres culturales con cupos limitados, inscribir personas y cancelar inscripciones existentes.

**Usuarios:** Aplicación pública, sin autenticación, registro de usuarios ni inicio de sesión.

**Base de datos:** MongoDB.

**Inicialización de datos:** Los talleres iniciales se cargarán mediante un script Seed.

### Funcionalidades principales

1. Consultar talleres con lugares disponibles.
2. Inscribir personas en talleres.
3. Evitar inscripciones duplicadas.
4. Dar de baja inscripciones existentes.
5. Actualizar correctamente la disponibilidad de los talleres.
6. Informar errores mediante mensajes claros y respuestas uniformes.

No desarrollar funcionalidades adicionales que no estén contempladas en la consigna.

---

## 2. Stack tecnológico obligatorio

El proyecto debe utilizar exclusivamente el stack MERN establecido en la consigna:

- **MongoDB:** Base de datos NoSQL.
- **Mongoose:** Modelado y acceso a datos.
- **Express:** Framework para el backend.
- **React:** Biblioteca para el frontend.
- **Node.js:** Entorno de ejecución del backend.
- **Vite:** Herramienta de desarrollo y construcción del frontend.
- **npm:** Gestor de dependencias.

No incorporar tecnologías alternativas que modifiquen el stack obligatorio.

Cualquier biblioteca o dependencia adicional deberá ser justificada y aprobada previamente por el desarrollador.

---

## 3. Estructura del repositorio

El repositorio debe mantener la siguiente organización en su raíz:

- `backend/`: Código del servidor.
- `frontend/`: Código de la interfaz de usuario.
- `docs/`: Documentación técnica y académica.
- `CLAUDE.md`: Instrucciones generales para Claude.

### Arquitectura del backend

El backend debe respetar una separación estricta de responsabilidades en cuatro capas:

**Routes (`/routes`)**

- Definir los endpoints de la API.
- Asociar las rutas con sus respectivos controladores y middlewares.

**Controllers (`/controllers`)**

- Recibir y gestionar las solicitudes HTTP.
- Acceder a los parámetros y datos enviados por el cliente.
- Realizar validaciones básicas de entrada.
- Invocar los servicios correspondientes.
- Devolver las respuestas HTTP apropiadas.

**Services (`/services`)**

- Contener la lógica de negocio.
- Ejecutar las operaciones necesarias mediante los modelos de Mongoose.
- Aplicar las reglas de inscripción, cancelación y disponibilidad.
- Gestionar los errores correspondientes.

**Models (`/models`)**

- Definir los esquemas y modelos de Mongoose.
- Establecer las propiedades y restricciones de los datos.

No colocar lógica de negocio dentro de las rutas ni concentrar todas las operaciones en los controladores.

---

## 4. Modelo de datos y reglas de negocio

El modelo principal será `Taller`.

Cada taller deberá contemplar los siguientes atributos:

- `nombre`: Nombre del taller.
- `descripcion`: Descripción del taller.
- `cupo`: Capacidad máxima de personas inscriptas.
- `inscriptos`: Lista de personas inscriptas, con nombre y email.
- `fechaInicio`: Fecha de inicio del taller.

### Reglas de negocio obligatorias

**Inscripciones:**

1. Solo se permite inscribir personas en talleres existentes.
2. No se puede superar el cupo máximo.
3. Se debe permitir la inscripción cuando queda exactamente un lugar disponible.
4. Se debe rechazar la inscripción cuando el taller está completo.
5. Una inscripción debe registrar nombre y email.

**Emails duplicados:**

1. No se permite que una misma dirección de email se inscriba dos veces en un mismo taller.
2. La comparación de emails debe ignorar las diferencias entre mayúsculas y minúsculas.
3. Los emails deben normalizarse antes de compararlos.
4. Un mismo email puede utilizarse para inscribirse en talleres diferentes.

**Cancelaciones:**

1. Se debe identificar el taller y el email de la persona.
2. Se debe eliminar la inscripción correspondiente.
3. La cancelación debe liberar exactamente un lugar.
4. Si el taller no existe, se debe responder HTTP 404.
5. Si la persona no está inscripta, se debe responder HTTP 404.

**Disponibilidad:**

La cantidad de lugares disponibles debe calcularse a partir de:

`Lugares disponibles = Cupo máximo - Cantidad de inscriptos`

No mantener un contador independiente de disponibilidad que pueda generar inconsistencias con la lista de inscriptos.

### Concurrencia

El sistema debe evitar que dos solicitudes simultáneas ocupen un mismo último lugar disponible.

Antes de implementar esta funcionalidad, analizar y proponer un mecanismo de actualización atómica compatible con MongoDB y Mongoose.

Explicar cómo se garantiza que el cupo máximo no pueda superarse.

---

## 5. Endpoints obligatorios

La API REST debe contar con tres endpoints de negocio:

**Endpoint 1: GET**

- Listar talleres con lugares disponibles.
- Informar la cantidad de lugares restantes.
- Excluir los talleres completos.

**Endpoint 2: POST**

- Registrar una inscripción.
- Recibir el identificador del taller.
- Recibir nombre y email.
- Validar existencia, disponibilidad y duplicación.

**Endpoint 3: DELETE**

- Cancelar una inscripción.
- Identificar el taller.
- Recibir el email utilizado durante la inscripción.
- Eliminar la inscripción y liberar el cupo.

No agregar endpoints de negocio adicionales sin autorización.

Las rutas definitivas, sus parámetros y sus contratos deberán establecerse y documentarse antes de implementar cada funcionalidad.

---

## 6. Formato uniforme de respuestas y errores

Todas las respuestas de la API deben mantener una estructura uniforme.

### Respuesta exitosa

Utilizar el siguiente formato:

```json
{
  "success": true,
  "data": {},
  "message": "Operación realizada correctamente"
}
```

El campo `message` podrá utilizarse para proporcionar información adicional.

### Respuesta de error

Utilizar el siguiente formato:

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

| Código | Utilización                              |
| ------ | ---------------------------------------- |
| 200    | Consulta o cancelación exitosa.          |
| 201    | Inscripción creada correctamente.        |
| 400    | Datos inválidos o incompletos.           |
| 404    | Taller o inscripción inexistente.        |
| 409    | Inscripción duplicada o taller completo. |
| 500    | Error interno del servidor.              |

Implementar un mecanismo centralizado de manejo de errores mediante middleware.

Los mensajes deben ser claros y comprensibles. Nunca exponer contraseñas, credenciales, detalles internos ni información sensible del servidor.

---

## 7. Flujo de trabajo obligatorio

Claude debe respetar el siguiente procedimiento antes de realizar cualquier implementación:

**1. Análisis**

Analizar la solicitud, la historia de usuario y los criterios de aceptación correspondientes.

**2. Planificación**

Presentar un plan de trabajo detallado antes de escribir o modificar código.

El plan debe incluir:

- Objetivo.
- Archivos que se crearán o modificarán.
- Cambios técnicos propuestos.
- Dependencias necesarias.
- Tests que se implementarán.
- Criterios de validación.

**3. Revisión y aprobación**

Esperar la aprobación explícita del desarrollador antes de ejecutar el plan.

No comenzar a programar por iniciativa propia.

**4. Implementación**

Trabajar de manera incremental, respetando las historias de usuario y tareas técnicas definidas en Trello.

**5. Testing**

Ejecutar las pruebas correspondientes y analizar sus resultados.

**6. Revisión**

Informar los cambios realizados, las decisiones técnicas y los posibles problemas detectados.

**7. Documentación**

Registrar las decisiones relevantes y los prompts utilizados durante el desarrollo.

---

## 8. Gestión de dependencias

- No instalar paquetes ni bibliotecas sin consultar previamente al desarrollador.
- Antes de proponer una dependencia, explicar su finalidad y por qué es necesaria.
- No instalar paquetes redundantes o innecesarios.
- Utilizar npm como gestor de paquetes.
- Informar qué dependencias se necesitan para cada etapa.

La instalación de dependencias requiere autorización explícita.

---

## 9. Testing y metodología TDD

El desarrollo debe priorizar la metodología Test Driven Development (TDD).

Siempre que corresponda:

1. Analizar los criterios de aceptación.
2. Diseñar los casos de prueba.
3. Escribir los tests antes de implementar la funcionalidad.
4. Ejecutar los tests y comprobar que detectan los escenarios esperados.
5. Implementar el código necesario.
6. Ejecutar nuevamente las pruebas.
7. Revisar los resultados.

### Tests obligatorios

**Backend:**

- Tests de integración de los tres endpoints.
- Validación de los casos borde.
- Verificación de códigos HTTP y formatos de respuesta.

**Frontend:**

- Tests de componentes.
- Validación de formularios.
- Estados de carga, vacío y error.
- Mensajes de éxito y error.

### Reglas sobre los tests

- Nunca modificar un test únicamente para conseguir que pase.
- No eliminar pruebas porque revelen errores de implementación.
- Si una prueba parece incorrecta, explicar el problema y solicitar autorización antes de modificarla.
- No afirmar que los tests pasan sin haberlos ejecutado.
- Informar los resultados reales de cada ejecución.

---

## 10. Inicialización de datos mediante Seed

Los talleres iniciales deben cargarse mediante un script Seed en MongoDB.

El script debe:

- Crear talleres de ejemplo.
- Respetar el modelo de datos establecido.
- Incluir nombre, descripción, cupo y fecha de inicio.
- Inicializar los talleres sin inscriptos.
- Poder ejecutarse mediante un comando npm.
- Evitar duplicaciones innecesarias cuando se ejecuta más de una vez.

---

## 11. Seguridad y variables de entorno

La seguridad de las credenciales es obligatoria.

- No incorporar contraseñas, claves, tokens ni cadenas de conexión directamente en el código.
- Utilizar variables de entorno para la configuración.
- Mantener los archivos `.env` fuera del repositorio.
- Incorporar `.env` al archivo `.gitignore`.
- Proporcionar un archivo `.env.example` con nombres y valores ficticios de ejemplo.
- No publicar credenciales en GitHub.
- No utilizar credenciales reales en documentación, capturas ni ejemplos.

Las variables necesarias deberán documentarse para el entorno local y el despliegue.

---

## 12. Frontend

El frontend debe desarrollarse con React y consumir la API mediante una capa independiente de servicios.

Los componentes visuales no deben contener directamente la lógica de comunicación HTTP.

La interfaz debe contemplar:

- Listado de talleres disponibles.
- Formulario de inscripción.
- Interfaz de cancelación.
- Indicadores de carga.
- Mensajes cuando no existen talleres disponibles.
- Mensajes de éxito.
- Mensajes de error comprensibles.

La aplicación debe ser pública y no incorporar autenticación.

No agregar funcionalidades fuera del alcance establecido.

---

## 13. Documentación obligatoria

El proyecto debe incluir los siguientes documentos:

**README.md**

- Objetivo del proyecto.
- Opción elegida.
- Tecnologías utilizadas.
- Estructura del repositorio.
- Instrucciones de instalación y ejecución local.
- Variables de entorno necesarias.
- Instrucciones para ejecutar los tests.

**docs/api.md**

- Documentación de los tres endpoints.
- Métodos HTTP.
- Parámetros y datos requeridos.
- Ejemplos de solicitudes y respuestas.
- Códigos HTTP.
- Posibles errores.

**docs/prompts.md**

- Prompts principales utilizados durante el desarrollo.
- Orden cronológico.
- Contexto de cada solicitud.
- Decisiones y correcciones realizadas.
- Al menos un prompt elaborado con ayuda de Claude, incluyendo objetivo, contexto, restricciones, formato y criterio de terminado.

**docs/reflexion.md**

- Entre 15 y 25 líneas.
- Decisiones tomadas por el desarrollador y por Claude.
- Errores encontrados y cómo se detectaron.
- Prompt más efectivo y sus motivos.
- Aspectos que se modificarían al comenzar nuevamente.

La documentación debe reflejar el proceso real de desarrollo. No inventar prompts, resultados, decisiones ni experiencias.

---

## 14. Revisión del código y responsabilidad del desarrollador

Claude debe explicar los cambios realizados y facilitar su revisión.

Al finalizar cada tarea debe informar:

- Archivos creados.
- Archivos modificados.
- Funcionalidades implementadas.
- Tests ejecutados.
- Resultados obtenidos.
- Posibles errores o limitaciones.
- Decisiones técnicas que requieren aprobación.

No realizar modificaciones importantes fuera del alcance autorizado.

No avanzar automáticamente hacia otras historias o tareas.

El desarrollador debe poder revisar y comprender cada cambio antes de continuar.

---

## 15. Regla principal

**Claude no debe asumir el control del proyecto.**

Debe trabajar como asistente de programación, respetando las instrucciones, los requisitos académicos, las historias de usuario y las decisiones del desarrollador.

Toda implementación debe estar justificada, probada y revisada.

El objetivo no es solamente construir una aplicación funcional, sino demostrar un proceso de desarrollo organizado, consciente y correctamente asistido por inteligencia artificial.
