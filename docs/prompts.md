# Registro de prompts utilizados

Durante el desarrollo del Sistema de Inscripción a Talleres utilicé OpenAI Codex y GitHub Copilot como herramientas de asistencia para analizar requerimientos, organizar tareas, implementar funcionalidades, revisar código y solucionar errores.

A continuación, se presentan los principales prompts utilizados, organizados según las etapas del proyecto.

## 1. Análisis y planificación inicial

**Herramienta:** OpenAI Codex / GitHub Copilot.

**Objetivo:** comprender los requerimientos y definir una estrategia de desarrollo.

**Prompt:**

Quiero desarrollar una aplicación web para gestionar la inscripción de personas a talleres con cupos limitados. Analizá los requerimientos del proyecto y proponé un plan de implementación antes de comenzar a programar.

**Contexto:** se trata de un sistema que debe permitir consultar talleres disponibles, inscribir personas, dar de baja inscripciones y visualizar los lugares restantes.

**Restricciones:**

- Utilizar MongoDB, Express, React y Node.js.
- Separar el proyecto en frontend y backend.
- Mantener una arquitectura organizada por capas.
- Evitar funcionalidades innecesarias.
- Contemplar pruebas para los casos principales y los casos límite.

**Formato:** presentar un plan por etapas, indicando funcionalidades, estructura de carpetas, endpoints y pruebas necesarias.

**Criterio de terminado:** disponer de un plan de trabajo claro que permita organizar la implementación.

## 2. Organización del trabajo en Trello

**Herramienta:** GitHub Copilot.

**Objetivo:** organizar el desarrollo mediante historias de usuario y tareas verificables.

**Prompt:**

A partir de los requerimientos del sistema de inscripción a talleres, ayudame a organizar el trabajo mediante historias de usuario.

Utilizá el formato «Como..., quiero..., para...». Cada historia debe tener criterios de aceptación verificables.

Contemplá las funcionalidades principales: consultar talleres disponibles, inscribir personas y dar de baja inscripciones. Incluí también las tareas necesarias para el frontend, backend, pruebas e integración.

**Contexto:** el tablero de Trello se utilizará para realizar el seguimiento del proyecto.

**Restricciones:** no crear tareas ajenas a la consigna ni duplicar historias existentes.

**Formato:** presentar las historias y sus criterios de aceptación de manera ordenada.

**Criterio de terminado:** contar con tareas concretas que permitan identificar el avance real del proyecto.

## 3. Implementación del backend

**Herramienta:** GitHub Copilot.

**Objetivo:** implementar los endpoints y la lógica de negocio.

**Prompt:**

Implementá el backend de la aplicación utilizando Node.js, Express y Mongoose.

El sistema debe permitir:

- Crear y listar talleres.
- Consultar los talleres que tengan lugares disponibles.
- Inscribir personas indicando nombre y correo electrónico.
- Impedir inscripciones duplicadas.
- Impedir inscripciones cuando el taller no tenga cupo.
- Dar de baja una inscripción y liberar el lugar correspondiente.
- Devolver respuestas JSON uniformes y códigos HTTP adecuados.

Organizá el código utilizando modelos, rutas, controladores y servicios.

Incorporá pruebas de integración para los casos habituales y los casos límite.

**Contexto:** el backend forma parte de una aplicación full-stack que será consumida desde un frontend desarrollado en React.

**Restricciones:** respetar la arquitectura existente, no modificar pruebas simplemente para conseguir que pasen y no incorporar credenciales al código.

**Formato:** implementar las funcionalidades siguiendo la estructura actual del proyecto e informar los archivos modificados.

**Criterio de terminado:** endpoints funcionales, validaciones correctas y pruebas automatizadas aprobadas.

## 4. Implementación del frontend

**Herramienta:** GitHub Copilot / OpenAI Codex.

**Objetivo:** desarrollar la interfaz de usuario y conectarla con el backend.

**Prompt:**

Desarrollá el frontend utilizando React y Vite.

La interfaz debe mostrar los talleres disponibles, sus descripciones, fechas de inicio, cantidad de personas inscriptas y lugares restantes.

Implementá formularios y ventanas modales para crear talleres, realizar inscripciones y consultar las personas inscriptas. Permití gestionar las inscripciones mediante las operaciones correspondientes.

Centralizá las solicitudes HTTP en una capa de servicios y contemplá estados de carga, ausencia de resultados y errores.

Mantené una interfaz visual clara, consistente y adaptable.

**Contexto:** la aplicación debe consumir la API desarrollada en el backend.

**Restricciones:** mantener la estructura del frontend, reutilizar componentes cuando corresponda y no modificar funcionalidades que ya funcionan sin justificación.

**Formato:** implementar los componentes y servicios necesarios e informar los cambios realizados.

**Criterio de terminado:** poder utilizar las funcionalidades desde la interfaz y comprobar que los cambios se reflejen correctamente en el backend.

## 5. Auditoría integral del proyecto

**Herramienta:** GitHub Copilot.

**Objetivo:** detectar problemas y verificar el cumplimiento de los requisitos de la consigna.

**Prompt:**

Realizá una auditoría integral del proyecto. Revisá el backend, frontend, modelos, controladores, servicios, rutas y pruebas.

Contrastá las funcionalidades implementadas con los requisitos originales del trabajo integrador.

Identificá:

- Funcionalidades pendientes.
- Errores de integración.
- Casos límite sin cobertura.
- Problemas de validación.
- Inconsistencias en las respuestas de la API.
- Posibles problemas de seguridad o configuración.

No modifiques funcionalidades que ya funcionan sin una justificación concreta. Presentá los hallazgos y proponé las correcciones necesarias.

**Contexto:** el proyecto ya cuenta con funcionalidades implementadas y pruebas automatizadas.

**Restricciones:** no eliminar código sin justificación, no modificar pruebas para ocultar errores y no realizar operaciones destructivas sobre Git.

**Formato:** presentar un informe con los hallazgos, su prioridad y las correcciones recomendadas.

**Criterio de terminado:** contar con un diagnóstico verificable y una lista de correcciones priorizadas.

## 6. Corrección del error de creación de talleres

**Herramienta:** GitHub Copilot.

**Objetivo:** solucionar un error que impedía crear talleres desde el frontend.

**Prompt:**

Al intentar crear un taller desde el frontend aparece el mensaje «El servidor devolvió una respuesta JSON inválida».

Investigá el flujo completo, desde el formulario hasta el controlador y el modelo de Mongoose.

Verificá la ruta, el método HTTP, los datos enviados, las validaciones y el formato de las respuestas del servidor.

Identificá la causa real del error y corregila. No te limites a ocultar el mensaje ni a modificar el frontend para que deje de mostrarlo.

Agregá o ajustá pruebas para la creación exitosa y los casos de datos inválidos. Ejecutá las pruebas del backend y frontend y verificá que la compilación continúe funcionando.

**Contexto:** la funcionalidad de creación de talleres estaba implementada, pero fallaba al probarla desde la interfaz.

**Restricciones:**

- No modificar archivos de entorno.
- No ejecutar seeds ni migraciones sobre MongoDB Atlas.
- No eliminar archivos ni ejecutar comandos destructivos de Git.
- No realizar commits ni push sin autorización.

**Formato:** informar la causa del error, los archivos modificados y los resultados de las pruebas.

**Criterio de terminado:** poder crear un taller desde la interfaz y comprobar que aparece correctamente en el listado.

## 7. Verificación final y pruebas

**Herramienta:** OpenAI Codex / GitHub Copilot.

**Objetivo:** comprobar el funcionamiento general de la aplicación antes de finalizar el desarrollo.

**Prompt:**

Realizá una verificación final del proyecto.

Ejecutá las pruebas automatizadas del backend y frontend, verificá la compilación del frontend y revisá que las funcionalidades principales sigan funcionando.

Comprobá especialmente:

- Creación de talleres.
- Consulta de talleres disponibles.
- Inscripción de personas.
- Prevención de inscripciones duplicadas.
- Control de cupos.
- Baja de inscripciones.
- Actualización de los lugares disponibles.

Informá cualquier error encontrado y no marques funcionalidades como completadas si no fueron verificadas.

**Contexto:** el proyecto se encuentra en su etapa final y debe prepararse para la entrega.

**Restricciones:** no realizar cambios innecesarios, no modificar archivos de configuración con credenciales y no realizar commits ni push sin autorización.

**Formato:** presentar un resumen de las pruebas ejecutadas, resultados y posibles pendientes.

**Criterio de terminado:** contar con una aplicación funcional, pruebas aprobadas y un diagnóstico final del estado del proyecto.

---

## Consideraciones sobre el uso de inteligencia artificial

OpenAI Codex y GitHub Copilot fueron utilizados como herramientas de asistencia durante el desarrollo.

Se recurrió a estas herramientas para analizar requerimientos, proponer soluciones, implementar funcionalidades, revisar código y resolver problemas técnicos.

Los resultados generados fueron revisados y contrastados con el comportamiento de la aplicación y los requisitos del trabajo integrador.

Las decisiones finales sobre el alcance, las prioridades, el diseño y la aceptación de las soluciones correspondieron al estudiante.
