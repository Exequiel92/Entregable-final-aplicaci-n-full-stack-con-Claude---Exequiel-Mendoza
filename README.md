# Sistema de Inscripción a Talleres

Aplicación web full-stack desarrollada como Trabajo Integrador. Permite gestionar talleres con cupos limitados, consultar su disponibilidad y administrar las inscripciones de las personas participantes.

## Aplicación desplegada

- **Frontend:** [Sistema de Inscripción a Talleres](https://sistema-inscripcion-talleres-fronte.vercel.app/)
- **Backend API:** [API de talleres](https://entregable-final-aplicaci-n-full-st.vercel.app/api/talleres)
- **Repositorio:** [GitHub – Sistema de Inscripción a Talleres](https://github.com/Exequiel92/Entregable-final-aplicaci-n-full-stack-con-Claude---Exequiel-Mendoza)

## Opción elegida

**Opción A – Inscripción a talleres.**

El objetivo es desarrollar una aplicación que permita gestionar la oferta de talleres y administrar las inscripciones, respetando la disponibilidad de cupos.

### Funcionalidades principales

- Crear y consultar talleres.
- Visualizar la descripción, fecha de inicio y capacidad de cada taller.
- Consultar la cantidad de personas inscriptas y los lugares disponibles.
- Inscribir personas indicando nombre y correo electrónico.
- Evitar inscripciones duplicadas dentro de un mismo taller.
- Validar la disponibilidad de cupos antes de realizar una inscripción.
- Consultar, editar y dar de baja inscripciones.
- Evitar direcciones de correo duplicadas dentro de un mismo taller.
- Eliminar uno o varios talleres mediante una selección múltiple y confirmación.
- Validar que los nombres de talleres no se repitan.
- Validar que las fechas de inicio no sean anteriores al día actual ni superen los cinco años futuros.
- Mantener la consistencia de los datos de los talleres y sus inscripciones.

## Tecnologías utilizadas

### Backend

- Node.js
- Express
- MongoDB
- Mongoose
- Supertest
- Node.js Test Runner

### Frontend

- React
- Vite
- JavaScript
- Vitest
- React Testing Library

### Base de datos

- MongoDB Atlas

### Herramientas de desarrollo y despliegue

- Visual Studio Code
- Git y GitHub
- OpenAI Codex
- GitHub Copilot
- Vercel
- Trello

## Arquitectura y estructura del proyecto

El proyecto utiliza una arquitectura full-stack organizada en dos aplicaciones independientes: backend y frontend, alojadas en un mismo repositorio.

```text
/
├── backend/
│   ├── src/
│   │   ├── controllers/
│   │   ├── middlewares/
│   │   ├── models/
│   │   ├── routes/
│   │   ├── services/
│   │   └── utils/
│   ├── scripts/
│   ├── tests/
│   ├── .env.example
│   └── package.json
│
├── frontend/
│   ├── src/
│   ├── .env.example
│   └── package.json
│
├── docs/
│   ├── CapturasTests/
│   ├── CapturaTableroTrello/
│   ├── api.md
│   ├── migraciones.md
│   ├── prompts.md
│   ├── reflexion.md
│   └── tableroTrello.md
│
├── AGENTS.md
├── CLAUDE.md
└── README.md
```

## Requisitos previos

Para instalar y ejecutar el proyecto localmente se necesita:

- Node.js.
- npm.
- Una instancia de MongoDB local o una base de datos en MongoDB Atlas.
- Git.

## Instalación y ejecución local

### 1. Clonar el repositorio

```bash
git clone https://github.com/Exequiel92/Entregable-final-aplicaci-n-full-stack-con-Claude---Exequiel-Mendoza.git

cd Entregable-final-aplicaci-n-full-stack-con-Claude---Exequiel-Mendoza
```

### 2. Configurar el backend

Ingresar a la carpeta del backend:

```bash
cd backend
```

Instalar las dependencias:

```bash
npm install
```

Crear un archivo `.env` tomando como referencia `.env.example`.

Configurar las siguientes variables:

```env
MONGODB_URI=<URI_DE_CONEXION_A_MONGODB>
PORT=3000
FRONTEND_ORIGIN=
```

**Variables de entorno:**

- `MONGODB_URI`: cadena de conexión a MongoDB.
- `PORT`: puerto en el que se ejecutará el servidor.
- `FRONTEND_ORIGIN`: origen o lista de orígenes autorizados para las solicitudes CORS. En desarrollo local puede dejarse vacío si se utiliza el proxy de Vite.

Iniciar el servidor:

```bash
npm start
```

El backend quedará disponible en:

```text
http://localhost:3000
```

#### Carga de datos de ejemplo

El proyecto incluye un script para cargar talleres de ejemplo:

```bash
npm run seed
```

Antes de ejecutarlo, verificar que `MONGODB_URI` apunte a una base de datos local o de desarrollo y no a una base de producción.

#### Migración de nombres de talleres

Para bases de datos existentes, se incluye una migración que normaliza los nombres de los talleres y crea un índice único parcial sobre el campo `nombreNormalizado`.

Ejecutar desde la carpeta `backend`:

```bash
npm run migrate:workshop-names
```

La migración:

- Comprueba si existen nombres duplicados después de su normalización.
- Completa el campo interno `nombreNormalizado`.
- Crea el índice único para impedir duplicados.
- Se detiene antes de realizar modificaciones si detecta nombres duplicados.

La migración ya fue ejecutada sobre la base de datos utilizada por la aplicación desplegada. En una nueva instalación o base de datos existente, debe verificarse previamente si corresponde ejecutarla.

No ejecutar migraciones sobre producción sin contar con una auditoría previa de los datos, un respaldo y autorización para realizar la operación.

### 3. Configurar el frontend

Abrir una segunda terminal e ingresar a la carpeta del frontend:

```bash
cd frontend
```

Instalar las dependencias:

```bash
npm install
```

Crear un archivo `.env` tomando como referencia `frontend/.env.example`.

En desarrollo local se puede dejar `VITE_API_BASE_URL` vacío para utilizar el proxy configurado en Vite, que dirige las solicitudes al backend en `http://localhost:3000`.

Para un entorno desplegado, esta variable debe contener el origen público del backend, sin agregar `/api`.

Iniciar el frontend:

```bash
npm run dev
```

La aplicación estará disponible habitualmente en:

```text
http://localhost:5173
```

## Despliegue en Vercel

El proyecto está organizado como un monorepo y utiliza dos proyectos independientes en Vercel, conectados al mismo repositorio de GitHub.

### Backend

- **Root Directory:** `backend`.
- **Runtime:** Node.js / Express.
- **Base de datos:** MongoDB Atlas.

Variables de entorno necesarias:

```env
MONGODB_URI=<URI_DE_CONEXION_A_MONGODB>
FRONTEND_ORIGIN=<ORIGENES_AUTORIZADOS>
```

### Frontend

- **Root Directory:** `frontend`.
- **Framework Preset:** Vite.
- **Build Command:** `npm run build`.
- **Output Directory:** `dist`.

Variable de entorno:

```env
VITE_API_BASE_URL=<ORIGEN_PUBLICO_DEL_BACKEND>
```

### Configuración de CORS

El backend utiliza una política CORS que permite solicitudes únicamente desde los orígenes autorizados mediante `FRONTEND_ORIGIN`.

La variable admite uno o varios dominios, separados por comas, manteniendo la validación exacta de cada origen.

Los valores deben configurarse según los dominios utilizados en los entornos Production y Preview.

### Conexión con MongoDB Atlas

El backend utiliza MongoDB Atlas como servicio de base de datos en la nube.

Para establecer la conexión desde Vercel es necesario configurar correctamente la cadena `MONGODB_URI` y las reglas de acceso de red de Atlas.

La configuración de acceso debe contemplar las características de conectividad del entorno de despliegue y aplicar las medidas de seguridad correspondientes.

## Pruebas automatizadas

El proyecto cuenta con pruebas automatizadas para verificar el comportamiento de los principales componentes y funcionalidades.

### Backend

Desde la carpeta `backend`:

```bash
npm test
```

Las pruebas contemplan, entre otros aspectos:

- Consulta y creación de talleres.
- Detección de nombres duplicados.
- Validación de fechas y cupos.
- Eliminación de talleres individuales y múltiples.
- Inscripción de personas.
- Validación de disponibilidad de cupos.
- Prevención de inscripciones duplicadas.
- Consulta, edición y baja de inscripciones.
- Manejo de registros existentes.
- Validación de solicitudes y respuestas HTTP.
- Configuración y comportamiento de CORS.

### Frontend

Desde la carpeta `frontend`:

```bash
npm test
```

Se verifican los componentes y los principales flujos de interacción de la aplicación.

### Compilación del frontend

Desde la carpeta `frontend`:

```bash
npm run build
```

Este comando permite comprobar que la aplicación se compile correctamente para producción.

## Variables de entorno y seguridad

Las credenciales y los datos de conexión se administran mediante variables de entorno.

Se deben respetar las siguientes consideraciones:

- No incorporar credenciales reales al repositorio.
- Mantener los archivos `.env` excluidos del control de versiones mediante `.gitignore`.
- Utilizar los archivos `.env.example` como referencia para configurar el entorno.
- No incluir contraseñas, tokens ni cadenas de conexión privadas en la documentación.
- Configurar las variables de producción directamente en Vercel.

## Documentación y evidencias

En la carpeta `docs/` se encuentra la documentación complementaria del proyecto.

| Archivo o carpeta       | Descripción                                                                                             |
| ----------------------- | ------------------------------------------------------------------------------------------------------- |
| `api.md`                | Documentación de los endpoints disponibles en la API.                                                   |
| `migraciones.md`        | Documentación de las migraciones y adecuaciones de datos.                                               |
| `prompts.md`            | Registro de los principales prompts utilizados durante el desarrollo con OpenAI Codex y GitHub Copilot. |
| `reflexion.md`          | Reflexión sobre las decisiones, dificultades y aprendizajes del proceso.                                |
| `tableroTrello.md`      | Acceso al tablero de gestión y seguimiento del proyecto.                                                |
| `CapturasTests/`        | Evidencias de ejecución de las pruebas automatizadas.                                                   |
| `CapturaTableroTrello/` | Evidencias visuales del seguimiento del proyecto en Trello.                                             |

### Evidencias de pruebas

**Backend:**

- [Ejecución de pruebas – Parte 1](./docs/CapturasTests/TestBackend/testBackend_pt1.png)
- [Ejecución de pruebas – Parte 2](./docs/CapturasTests/TestBackend/testBackend_pt2.png)
- [Ejecución de pruebas – Parte 3](./docs/CapturasTests/TestBackend/testBackend_pt3.png)
- [Ejecución de pruebas – Parte 4](./docs/CapturasTests/TestBackend/testBackend_pt4.png)
- [Ejecución de pruebas – Parte 5](./docs/CapturasTests/TestBackend/testBackend_pt5.png)

**Frontend:**

- [Ejecución de pruebas](./docs/CapturasTests/TestFrontend/testFrontend.png)

## Gestión del proyecto

Durante el desarrollo se utilizó Trello para organizar las tareas, definir prioridades, realizar el seguimiento de las historias de usuario y registrar el avance de las distintas etapas de implementación.

El tablero permitió visualizar el estado de las actividades y realizar un seguimiento del proceso de desarrollo.

El acceso al tablero se encuentra documentado en `docs/tableroTrello.md`.

## Repositorio

El código fuente, las pruebas y la documentación del proyecto se encuentran disponibles en:

[GitHub – Sistema de Inscripción a Talleres](https://github.com/Exequiel92/Entregable-final-aplicaci-n-full-stack-con-Claude---Exequiel-Mendoza)

## Autenticación y autorización

El sistema no implementa mecanismos de autenticación ni autorización, ya que estos no forman parte de los requisitos establecidos para el proyecto.

Por lo tanto, la aplicación es de acceso público y no contempla usuarios, inicio de sesión, roles ni permisos diferenciados.

Cualquier persona que acceda al sistema puede utilizar las funcionalidades disponibles, incluyendo:

- Consultar y crear talleres.
- Inscribir y dar de baja participantes.
- Consultar y editar inscripciones.
- Gestionar y eliminar talleres.

Esta decisión responde al alcance académico definido para el Trabajo Integrador. Sin embargo, debe tenerse en cuenta que la aplicación no incorpora controles de acceso para restringir estas operaciones y que, por lo tanto, no está preparada para un entorno de producción que requiera permisos diferenciados.
