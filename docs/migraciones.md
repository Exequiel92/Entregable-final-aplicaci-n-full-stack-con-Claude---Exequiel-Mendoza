# Migraciones de base de datos

## Identificadores de inscripciones

Las inscripciones nuevas reciben un ObjectId de Mongoose. Para conservar la compatibilidad con los documentos anteriores, se incluye una migración que asigna IDs únicamente a las inscripciones que todavía no tienen uno, preserva sus datos y puede ejecutarse más de una vez.

La migración se limita intencionalmente a MongoDB local. No se conecta a MongoDB Atlas ni a otros hosts remotos. No la ejecutes contra una base de datos de producción.

Desde PowerShell, con una instancia local de MongoDB disponible:

```powershell
$env:MONGODB_URI = 'mongodb://127.0.0.1:27017/talleres'
npm.cmd --prefix backend run migrate:registration-ids
```

El proceso informa cuántas inscripciones y talleres modificó. Si encuentra datos que cambiaron durante la operación o una inscripción con formato inválido, falla explícitamente. Antes de migrar una copia de datos, conserva un respaldo y valida el resultado.

La suite automatizada prueba la migración con `mongodb-memory-server`; no ejecuta este script ni se conecta a Atlas.

## Nombres normalizados de talleres

El índice único que evita nombres duplicados ante solicitudes simultáneas utiliza el campo interno `nombreNormalizado`.

Para una base de datos existente, la migración `migrate:workshop-names` comprueba primero si existen nombres duplicados después de su normalización. Si detecta duplicados, se detiene antes de modificar documentos. Si no existen, completa el campo `nombreNormalizado` y crea el índice único parcial correspondiente.

La migración no modifica los nombres visibles, las descripciones, los cupos, las fechas ni las inscripciones. Es idempotente, por lo que puede ejecutarse nuevamente sin volver a modificar los documentos que ya fueron normalizados.

### Ejecución y verificación

La migración fue ejecutada correctamente sobre la base de datos utilizada por la aplicación desplegada en MongoDB Atlas:

```bash
npm run migrate:workshop-names
```

Resultado informado por el proceso:

```text
Migración completada: 9 talleres normalizados.
```

Posteriormente, se verificó en MongoDB Atlas que no quedaran documentos sin el campo `nombreNormalizado`, mediante la siguiente consulta:

```javascript
{
  nombreNormalizado: {
    $exists: false;
  }
}
```

El resultado fue de cero documentos.

También se comprobó en la pestaña **Indexes** de MongoDB Atlas que el índice `nombre_normalizado_unique` se encuentra creado y en estado `READY`, con las propiedades `UNIQUE` y `PARTIAL`.

Estas verificaciones confirman que los talleres existentes fueron normalizados y que el índice necesario para impedir nombres duplicados se encuentra disponible.

### Consideraciones

El script utiliza la variable de entorno `MONGODB_URI`. Antes de ejecutarlo, verificá cuidadosamente que apunte al entorno aprobado.

La aplicación desactiva la creación automática de índices en producción para evitar que esta operación ocurra al iniciar el servidor. En consecuencia, las migraciones deben ejecutarse de manera controlada y verificarse antes de considerar finalizada una actualización de la base de datos.
