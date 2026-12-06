# API

Base URL local: `http://localhost:3000/api`

Todas las respuestas exitosas usan `{ "success": true, "data": {}, "message": "..." }`. Los errores usan `{ "success": false, "error": { "code": "...", "message": "..." } }`.

## Listar talleres disponibles

`GET /talleres`

No requiere parámetros. Solo incluye talleres con lugares disponibles.

```json
{
  "success": true,
  "data": [
    {
      "_id": "65a000000000000000000001",
      "nombre": "Cerámica",
      "descripcion": "Técnicas iniciales.",
      "fechaInicio": "2027-06-01T00:00:00.000Z",
      "cantidadInscriptos": 2,
      "lugaresDisponibles": 3
    }
  ],
  "message": "Talleres disponibles obtenidos correctamente"
}
```

## Listar talleres para gestión

`GET /talleres/gestion`

Devuelve todos los talleres, incluidos los completos, con su disponibilidad calculada. No expone la lista de inscriptos; la ruta permite validar nombres y seleccionar talleres para eliminar sin cambiar el contrato de `GET /talleres`.

```json
{
  "success": true,
  "data": [
    {
      "_id": "65a000000000000000000001",
      "nombre": "Cerámica",
      "descripcion": "Técnicas iniciales.",
      "cupo": 5,
      "fechaInicio": "2027-06-01T00:00:00.000Z",
      "cantidadInscriptos": 5,
      "lugaresDisponibles": 0
    }
  ],
  "message": "Talleres obtenidos correctamente"
}
```

## Crear taller

`POST /talleres`

El cuerpo acepta `nombre`, `descripcion`, `cupo` entero positivo y `fechaInicio`. El nombre se normaliza ignorando mayúsculas y espacios repetidos/exteriores; si ya existe un taller con ese nombre, responde `409 DUPLICATE_WORKSHOP_NAME`.

La fecha debe ser una fecha calendario entre hoy y los próximos cinco años, ambos inclusive. Se utiliza `America/Argentina/Buenos_Aires` como zona horaria común y las fechas se almacenan a medianoche UTC. En años no bisiestos, el límite correspondiente al 29 de febrero se ajusta al último día válido del mes.

Las inscripciones y la disponibilidad se inicializan en el servidor; no se aceptan como campos del cliente.

```json
{
  "nombre": "Dibujo",
  "descripcion": "Técnicas iniciales de dibujo.",
  "cupo": 5,
  "fechaInicio": "2027-06-01T00:00:00.000Z"
}
```

Responde `201` con el taller creado, `cantidadInscriptos: 0` y `lugaresDisponibles` igual al cupo.

```json
{
  "success": true,
  "data": {
    "_id": "65a000000000000000000002",
    "nombre": "Dibujo",
    "descripcion": "Técnicas iniciales de dibujo.",
    "cupo": 5,
    "fechaInicio": "2027-06-01T00:00:00.000Z",
    "cantidadInscriptos": 0,
    "lugaresDisponibles": 5
  },
  "message": "Taller creado correctamente"
}
```

Los datos incompletos o inválidos responden `400 VALIDATION_ERROR` en el formato de error uniforme.

La protección contra nombres duplicados simultáneos se basa en un índice único sobre `nombreNormalizado`. En una base existente, antes de habilitar el índice hay que ejecutar una auditoría de duplicados y la migración documentada en [migraciones.md](./migraciones.md). El servidor de producción no crea índices automáticamente.

## Inscribir a una persona

`POST /talleres/:id/inscripciones`

El identificador debe ser un ObjectId de MongoDB. El cuerpo requiere:

```json
{
  "nombre": "Ana María",
  "email": "ana@example.com"
}
```

Responde `201` con `tallerId` y la disponibilidad actualizada. Devuelve `404 WORKSHOP_NOT_FOUND` si el taller no existe, `409 DUPLICATE_INSCRIPTION` si el email ya está inscripto y `409 WORKSHOP_FULL` si no quedan lugares.

```json
{
  "success": true,
  "data": {
    "tallerId": "65a000000000000000000001",
    "lugaresDisponibles": 2
  },
  "message": "Inscripción realizada correctamente"
}
```

## Consultar inscriptos

`GET /talleres/:id/inscripciones`

Devuelve el identificador del taller, los lugares disponibles y las inscripciones. Cada inscripción incluye un `_id` estable, además de `nombre` y `email`.

```json
{
  "success": true,
  "data": {
    "tallerId": "65a000000000000000000001",
    "lugaresDisponibles": 2,
    "inscriptos": [
      {
        "_id": "65a000000000000000000010",
        "nombre": "Ana María",
        "email": "ana@example.com"
      }
    ]
  },
  "message": "Inscriptos obtenidos correctamente"
}
```

## Editar una inscripción

`PUT /talleres/:id/inscripciones/:inscripcionId`

El cuerpo requiere un nombre y un email válidos:

```json
{
  "nombre": "Ana María Pérez",
  "email": "ana@example.com"
}
```

Responde `200` al actualizar. Devuelve `404 WORKSHOP_NOT_FOUND` o `404 INSCRIPTION_NOT_FOUND` si no existen el taller o la inscripción, y `409 DUPLICATE_INSCRIPTION` si el email ya pertenece a otra inscripción del mismo taller.

```json
{
  "success": true,
  "data": {
    "tallerId": "65a000000000000000000001",
    "lugaresDisponibles": 2
  },
  "message": "Inscripción actualizada correctamente"
}
```

## Dar de baja una inscripción

`DELETE /talleres/:id/inscripciones/:inscripcionId`

La baja identifica una inscripción por su ID estable y elimina exactamente esa inscripción. Responde `200` con la disponibilidad actualizada; devuelve `404 WORKSHOP_NOT_FOUND` o `404 INSCRIPTION_NOT_FOUND` cuando corresponda.

```json
{
  "success": true,
  "data": {
    "tallerId": "65a000000000000000000001",
    "lugaresDisponibles": 3
  },
  "message": "Inscripción cancelada correctamente"
}
```

El contrato aplicado para la baja utiliza el ID estable de la inscripción, de acuerdo con HU-04/TASK-19 y la decisión del desarrollador. La consigna general inicial también menciona identificar la baja por email; esa discrepancia queda resuelta aquí sin modificar el comportamiento actual de la API.

## Eliminar talleres

`DELETE /talleres`

Recibe una lista no vacía de identificadores ObjectId válidos y únicos:

```json
{
  "ids": [
    "65a000000000000000000001",
    "65a000000000000000000002"
  ]
}
```

La operación es transaccional: si algún identificador es inválido responde `400 INVALID_WORKSHOP_IDS`; si algún taller ya no existe responde `404 WORKSHOP_NOT_FOUND` y no elimina ninguno. Si todos existen, elimina los talleres y sus inscripciones embebidas y responde `200` con `deletedCount` y `deletedIds`.

```json
{
  "success": true,
  "data": {
    "deletedCount": 2,
    "deletedIds": [
      "65a000000000000000000001",
      "65a000000000000000000002"
    ]
  },
  "message": "Talleres eliminados correctamente"
}
```

**Advertencia de acceso:** la aplicación no tiene autenticación. Este endpoint destructivo también queda públicamente accesible si se despliega; la confirmación de la interfaz no sustituye autorización en el servidor.

## Errores comunes

| HTTP | Código | Significado |
| --- | --- | --- |
| 400 | `VALIDATION_ERROR` | Datos incompletos o inválidos. |
| 400 | `INVALID_WORKSHOP_ID` / `INVALID_INSCRIPTION_ID` | Identificador mal formado. |
| 400 | `INVALID_WORKSHOP_IDS` | Lista de talleres vacía, duplicada o con IDs inválidos. |
| 400 | `INVALID_JSON` | El cuerpo no contiene JSON válido. |
| 404 | `WORKSHOP_NOT_FOUND` / `INSCRIPTION_NOT_FOUND` | Taller o inscripción inexistente. |
| 409 | `DUPLICATE_INSCRIPTION` / `WORKSHOP_FULL` / `DUPLICATE_WORKSHOP_NAME` | Email duplicado, taller completo o nombre de taller repetido. |
| 500 | `INTERNAL_SERVER_ERROR` | Error interno; no se exponen detalles del servidor. |

Ejemplo de error de inscripción duplicada:

```json
{
  "success": false,
  "error": {
    "code": "DUPLICATE_INSCRIPTION",
    "message": "Este correo electrónico ya está inscripto en el taller"
  }
}
```
