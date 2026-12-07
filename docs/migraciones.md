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

El índice único que evita nombres duplicados ante solicitudes simultáneas utiliza el campo interno `nombreNormalizado`. Para una base existente, `migrate:workshop-names` primero revisa todos los nombres normalizados. Si detecta duplicados, se detiene antes de modificar documentos. Si no existen, solo completa ese campo y crea el índice único; la operación es idempotente.

La migración no cambia nombres visibles, descripciones, cupos, fechas ni inscripciones. Antes de ejecutarla sobre una base real se requiere una auditoría de lectura, un respaldo y autorización explícita. No se ejecutó como parte de esta implementación.

```powershell
npm.cmd --prefix backend run migrate:workshop-names
```

El script utiliza `MONGODB_URI`; verificá cuidadosamente que apunte al entorno aprobado antes de ejecutarlo. La aplicación desactiva la creación automática de índices en producción para que esta operación no ocurra al iniciar el servidor.
