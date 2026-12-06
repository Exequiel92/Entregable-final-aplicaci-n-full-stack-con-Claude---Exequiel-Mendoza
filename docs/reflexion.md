# Reflexión sobre el desarrollo del proyecto

El desarrollo de este proyecto me permitió integrar conocimientos de frontend, backend, bases de datos y pruebas de software.
Elegí la Opción A porque me permitía desarrollar una aplicación concreta para resolver una necesidad de gestión de talleres.
Definí las funcionalidades principales: crear y consultar talleres, inscribir personas, dar de baja inscripciones y visualizar los cupos disponibles.
También decidí utilizar el stack MERN, con MongoDB, Express, React y Node.js.
Para organizar el trabajo utilicé Trello, donde dividí el proyecto en historias de usuario y tareas más pequeñas.
Durante el desarrollo utilicé OpenAI Codex y GitHub Copilot como herramientas de asistencia para programar.
Codex me permitió trabajar sobre el proyecto, analizar su estructura y avanzar en distintas tareas de implementación.
Copilot me ayudó a desarrollar funcionalidades, revisar código, detectar problemas y proponer correcciones.
Las decisiones sobre el alcance, las prioridades y el diseño de la aplicación fueron tomadas por mí.
También fui responsable de revisar las propuestas de las herramientas y comprobar que las soluciones funcionaran correctamente.
Uno de los problemas más importantes apareció al intentar crear un taller nuevo desde la interfaz.
La aplicación mostraba el mensaje «El servidor devolvió una respuesta JSON inválida» y no permitía completar la operación.
La respuesta HTTP confirmó que el backend activo no había cargado la ruta POST: devolvía 404 HTML y permitía solo GET y HEAD.
Se reinició el backend con las rutas actualizadas, se agregó una respuesta JSON para rutas inexistentes y se verificó la creación y el listado del taller.
El prompt más útil fue el que solicitaba una auditoría integral del proyecto y contrastaba su estado con los requisitos de la consigna.
Esto permitió identificar aspectos pendientes, ordenar las correcciones y evitar incorporar funcionalidades innecesarias.
Si comenzara nuevamente, definiría los casos de prueba desde la planificación inicial y verificaría cada funcionalidad antes de avanzar.
También registraría los prompts y las decisiones tomadas durante el desarrollo, en lugar de reconstruir esa documentación al finalizar.
Por último, reservaría más tiempo para la documentación y el despliegue de la aplicación.
Considero que el proyecto fue una experiencia valiosa porque me permitió comprender que desarrollar software implica planificar, implementar, probar y corregir continuamente.
