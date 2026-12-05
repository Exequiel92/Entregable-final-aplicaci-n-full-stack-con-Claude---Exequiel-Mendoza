# Migración de identificadores de inscripciones

Las inscripciones nuevas reciben un ObjectId de Mongoose. Para conservar la compatibilidad con los documentos anteriores, se incluye una migración que asigna IDs únicamente a las inscripciones que todavía no tienen uno, preserva sus datos y puede ejecutarse más de una vez.

La migración se limita intencionalmente a MongoDB local. No se conecta a MongoDB Atlas ni a otros hosts remotos. No la ejecutes contra una base de datos de producción.

Desde PowerShell, con una instancia local de MongoDB disponible:

```powershell
$env:MONGODB_URI = 'mongodb://127.0.0.1:27017/talleres'
npm.cmd --prefix backend run migrate:registration-ids
```

El proceso informa cuántas inscripciones y talleres modificó. Si encuentra datos que cambiaron durante la operación o una inscripción con formato inválido, falla explícitamente. Antes de migrar una copia de datos, conserva un respaldo y valida el resultado.

La suite automatizada prueba la migración con `mongodb-memory-server`; no ejecuta este script ni se conecta a Atlas.
