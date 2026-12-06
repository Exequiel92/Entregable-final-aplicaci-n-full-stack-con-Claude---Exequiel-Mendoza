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

## Crear taller

`POST /talleres`

El cuerpo acepta `nombre`, `descripcion`, `cupo` entero positivo y `fechaInicio` válida. Las inscripciones y la disponibilidad se inicializan en el servidor; no se aceptan como campos del cliente.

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

## Errores comunes

| HTTP | Código | Significado |
| --- | --- | --- |
| 400 | `VALIDATION_ERROR` | Datos incompletos o inválidos. |
| 400 | `INVALID_WORKSHOP_ID` / `INVALID_INSCRIPTION_ID` | Identificador mal formado. |
| 400 | `INVALID_JSON` | El cuerpo no contiene JSON válido. |
| 404 | `WORKSHOP_NOT_FOUND` / `INSCRIPTION_NOT_FOUND` | Taller o inscripción inexistente. |
| 409 | `DUPLICATE_INSCRIPTION` / `WORKSHOP_FULL` | Email duplicado o taller completo. |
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
