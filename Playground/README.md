# Seguimiento psicologico MVP

Aplicacion base para psicologos que necesitan automatizar seguimientos a pacientes.

## Incluye

- Recordatorios de tareas pendientes por paciente.
- Encuesta recurrente de bienestar con puntaje de 1 a 10.
- Alertas clinicas cuando el bienestar cae o el riesgo es alto.
- Dashboard para revisar pacientes, tareas y mensajes programados.

## Ejecutar

```bash
node server.js
```

Luego abre `http://localhost:3000`.

## Siguiente evolucion recomendada

1. Persistir pacientes y respuestas en una base de datos.
2. Integrar canales reales como WhatsApp, email o SMS.
3. Configurar reglas por terapeuta: frecuencia, horarios, escalamiento y alertas.
4. Agregar autenticacion, consentimiento informado y auditoria clinica.
