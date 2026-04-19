function scoreTone(score) {
  if (score <= 3) return "danger";
  if (score <= 5) return "warn";
  return "good";
}

function riskClass(riskLevel) {
  return `risk-${riskLevel}`;
}

function statusClass(level) {
  return `status-pill ${level}`;
}

function formatTrend(trend) {
  const map = {
    improving: "Mejorando",
    stable: "Estable",
    falling: "Descendiendo",
    falling_fast: "Caida rapida"
  };
  return map[trend] || trend;
}

function calculatePatientInsights(patient) {
  const overdueTasks = patient.overdueTasks.length;
  const latestScore = patient.latestWellbeing.score;
  const progress = Math.max(15, Math.min(92, Math.round(((10 - overdueTasks) / 10) * 100 + latestScore * 4)));
  const retentionRisk = overdueTasks > 0 || latestScore <= 4 ? "high" : latestScore <= 6 ? "medium" : "normal";
  const adherence = Math.max(35, Math.min(96, 100 - overdueTasks * 18 - (10 - latestScore) * 4));

  return { overdueTasks, latestScore, progress, adherence, retentionRisk };
}

function buildGlobalInsights(data) {
  const enrichedPatients = data.patients.map((patient) => ({
    ...patient,
    insights: calculatePatientInsights(patient)
  }));

  const highEngagement = enrichedPatients.filter((patient) => patient.insights.adherence >= 75).length;
  const mediumEngagement = enrichedPatients.filter(
    (patient) => patient.insights.adherence >= 55 && patient.insights.adherence < 75
  ).length;
  const lowEngagement = enrichedPatients.filter((patient) => patient.insights.adherence < 55).length;
  const avgWellbeing = Math.round(
    enrichedPatients.reduce((sum, patient) => sum + patient.latestWellbeing.score, 0) / enrichedPatients.length
  );
  const avgAdherence = Math.round(
    enrichedPatients.reduce((sum, patient) => sum + patient.insights.adherence, 0) / enrichedPatients.length
  );

  return {
    enrichedPatients,
    retention: {
      active: data.stats.totalPatients,
      respondedWeekly: data.stats.totalPatients,
      completedTasks: Math.max(0, data.stats.totalPatients - 1),
      retainedNextSession: Math.max(1, data.stats.totalPatients - 1)
    },
    engagement: {
      highEngagement,
      mediumEngagement,
      lowEngagement,
      avgWellbeing,
      avgAdherence,
      responsesToday: data.automations.filter((item) => item.type === "wellbeing_survey").length,
      completionForecast: Math.round((avgAdherence + avgWellbeing * 6) / 2)
    }
  };
}

function renderPatientBoard(patients) {
  const node = document.querySelector("#patient-board");
  if (!node) return;

  node.innerHTML = patients
    .map(
      (patient) => `
        <article class="patient-row">
          <div class="patient-main">
            <div>
              <div class="patient-name">${patient.name}</div>
              <p class="patient-subcopy">${patient.therapist} · ${patient.contactChannel} · Proxima sesion ${patient.nextSession}</p>
            </div>
            <div class="patient-metrics">
              <span class="tiny-pill ${scoreTone(patient.latestWellbeing.score)}">Bienestar ${patient.latestWellbeing.score}/10</span>
              <span class="tiny-pill ${patient.insights.retentionRisk === "high" ? "danger" : patient.insights.retentionRisk === "medium" ? "warn" : "good"}">Adherencia ${patient.insights.adherence}%</span>
              <span class="tiny-pill">${formatTrend(patient.wellbeingTrend)}</span>
            </div>
          </div>
          <div class="patient-actions">
            <span class="${riskClass(patient.riskLevel)}">${patient.riskLevel}</span>
            <span class="${statusClass(patient.insights.retentionRisk)}">Seguimiento ${patient.insights.retentionRisk}</span>
          </div>
        </article>
      `
    )
    .join("");
}

function renderTaskTable(patients) {
  const node = document.querySelector("#task-table");
  if (!node) return;

  const tasks = patients.flatMap((patient) =>
    patient.pendingTasks.map((task) => ({
      ...task,
      patientName: patient.name,
      therapist: patient.therapist
    }))
  );

  node.innerHTML = tasks
    .map((task) => {
      const urgency = task.status === "overdue" || task.dueDate <= "2026-04-10" ? "high" : "normal";
      return `
        <div class="task-row">
          <div class="task-row-top">
            <div>
              <strong>${task.title}</strong>
              <p class="muted">${task.patientName} · ${task.therapist}</p>
            </div>
            <span class="${statusClass(urgency)}">${urgency === "high" ? "Vence hoy" : "En curso"}</span>
          </div>
          <p class="muted">${task.description}</p>
          <span class="task-meta">Fecha objetivo: ${task.dueDate}</span>
        </div>
      `;
    })
    .join("");
}

function renderAutomationFeed(data) {
  const node = document.querySelector("#automation-feed");
  if (!node) return;

  node.innerHTML = data.automations
    .map(
      (item) => `
        <div class="automation-item">
          <div class="automation-item-head">
            <div>
              <strong>${item.patientName}</strong>
              <p>${item.type.replaceAll("_", " ")} · ${item.channel}</p>
            </div>
            <span class="${statusClass(item.urgency)}">${item.urgency}</span>
          </div>
          <p>${item.message}</p>
          <span class="task-meta">${item.scheduledFor}</span>
        </div>
      `
    )
    .join("");
}

function renderRetentionViews(insights) {
  const funnel = document.querySelector("#retention-funnel");
  const retentionGrid = document.querySelector("#retention-grid");
  const health = document.querySelector("#portfolio-health");

  if (funnel) {
    const steps = [
      { label: "Pacientes activos", value: insights.retention.active },
      { label: "Responden encuesta semanal", value: insights.retention.respondedWeekly },
      { label: "Completan al menos una tarea", value: insights.retention.completedTasks },
      { label: "Llegan a la siguiente sesion", value: insights.retention.retainedNextSession }
    ];
    const max = steps[0].value || 1;

    funnel.innerHTML = steps
      .map((step) => {
        const width = Math.max(18, Math.round((step.value / max) * 100));
        return `
          <div class="funnel-step">
            <strong>${step.label}</strong>
            <p class="muted">${step.value} paciente(s)</p>
            <div class="funnel-bar"><span style="width:${width}%"></span></div>
          </div>
        `;
      })
      .join("");
  }

  if (retentionGrid) {
    const cards = [
      {
        title: "Adherencia alta",
        value: `${insights.engagement.highEngagement} paciente(s)`,
        copy: "Mantienen tareas al dia y responden a los seguimientos."
      },
      {
        title: "Adherencia media",
        value: `${insights.engagement.mediumEngagement} paciente(s)`,
        copy: "Conviene ajustar frecuencia o tono de contacto."
      },
      {
        title: "Adherencia baja",
        value: `${insights.engagement.lowEngagement} paciente(s)`,
        copy: "Riesgo de abandono o baja continuidad terapeutica."
      },
      {
        title: "Bienestar promedio",
        value: `${insights.engagement.avgWellbeing}/10`,
        copy: "Cruce entre sesiones, tareas y ausentismo."
      }
    ];

    retentionGrid.innerHTML = cards
      .map(
        (card) => `
          <div class="retention-card">
            <strong>${card.title}</strong>
            <div class="metric-value">${card.value}</div>
            <p>${card.copy}</p>
          </div>
        `
      )
      .join("");
  }

  if (health) {
    const rows = [
      { label: "Pacientes con continuidad saludable", value: `${insights.engagement.highEngagement}/${insights.retention.active}` },
      { label: "Promedio de adherencia", value: `${insights.engagement.avgAdherence}%` },
      { label: "Prevision de completitud de tareas", value: `${insights.engagement.completionForecast}%` }
    ];

    health.innerHTML = rows
      .map(
        (row) => `
          <div class="health-row">
            <span>${row.label}</span>
            <strong>${row.value}</strong>
          </div>
        `
      )
      .join("");
  }
}

function renderLiveViews(patients) {
  const timeline = document.querySelector("#live-timeline");
  const spotlight = document.querySelector("#patient-spotlight");
  if (!timeline && !spotlight) return;

  if (timeline) {
    const items = patients.flatMap((patient) => [
      {
        time: patient.preferredCheckInTime,
        title: `${patient.name} recibio encuesta de bienestar`,
        copy: `Canal ${patient.contactChannel}. Ultimo bienestar: ${patient.latestWellbeing.score}/10.`
      },
      {
        time: patient.preferredCheckInTime,
        title: `${patient.name} tiene ${patient.pendingTasks.length} tarea(s) activa(s)`,
        copy: `Proxima sesion ${patient.nextSession}. Tendencia: ${formatTrend(patient.wellbeingTrend)}.`
      }
    ]);

    timeline.innerHTML = items
      .sort((a, b) => a.time.localeCompare(b.time))
      .map(
        (item) => `
          <div class="timeline-item">
            <span class="timeline-time">${item.time}</span>
            <div>
              <strong>${item.title}</strong>
              <p class="muted">${item.copy}</p>
            </div>
          </div>
        `
      )
      .join("");
  }

  if (spotlight) {
    const patient = [...patients].sort((a, b) => b.insights.progress - a.insights.progress)[0];
    spotlight.innerHTML = `
      <div class="spotlight-header">
        <div>
          <strong>${patient.name}</strong>
          <p>${patient.carePlan}</p>
        </div>
        <span class="${statusClass(patient.insights.retentionRisk)}">${patient.insights.adherence}% adherencia</span>
      </div>
      <div class="progress-block">
        <div class="progress-row">
          <span>Avance del plan</span>
          <strong>${patient.insights.progress}%</strong>
        </div>
        <div class="progress-bar"><span style="width:${patient.insights.progress}%"></span></div>
      </div>
      <p>Ultimo registro: ${patient.latestWellbeing.mood}. Nota clinica: ${patient.latestWellbeing.note}</p>
    `;
  }
}

function renderOverview(data) {
  const metrics = document.querySelector("#overview-metrics");
  const alerts = document.querySelector("#overview-alerts");
  const signals = document.querySelector("#overview-signals");

  if (metrics) {
    const cards = [
      { label: "Pacientes activos", value: data.stats.totalPatients, helper: "Cartera clínica actual" },
      { label: "Tareas pendientes", value: data.stats.pendingTasks, helper: "Pendientes globales del día" },
      { label: "Reportes negativos", value: data.stats.negativeSurveyReports, helper: "Encuestas bajo umbral" },
      { label: "Bienestar promedio", value: `${data.stats.avgWellbeing}/10`, helper: "Media agregada sin detalle individual" }
    ];

    metrics.innerHTML = cards
      .map(
        (card) => `
          <article class="metric-card">
            <p class="metric-label">${card.label}</p>
            <strong class="metric-value">${card.value}</strong>
            <p class="muted">${card.helper}</p>
          </article>
        `
      )
      .join("");
  }

  if (alerts) {
    alerts.innerHTML = data.alerts
      .map(
        (alert) => `
          <article class="alert-card">
            <strong>${alert.segment} · ${alert.severity}</strong>
            <p>${alert.summary}</p>
            <p class="muted">Referencia clínica: ${alert.therapist}</p>
            <p class="muted">${alert.recommendation}</p>
          </article>
        `
      )
      .join("");
  }

  if (signals) {
    const rows = [
      { label: "Pacientes con senal media", value: data.earlySignals.mediumRiskSignals },
      { label: "Pacientes estables", value: data.earlySignals.stablePatients },
      { label: "Tendencia descendente", value: data.earlySignals.fallingTrendPatients },
      { label: "Mensajes programados", value: data.stats.scheduledMessages }
    ];

    signals.innerHTML = rows
      .map(
        (row) => `
          <div class="health-row">
            <span>${row.label}</span>
            <strong>${row.value}</strong>
          </div>
        `
      )
      .join("");
  }
}

async function boot() {
  const page = document.body.dataset.page;

  if (page === "overview") {
    const response = await fetch("/api/overview");
    renderOverview(await response.json());
    return;
  }

  const response = await fetch("/api/dashboard");
  const data = await response.json();
  const insights = buildGlobalInsights(data);

  if (page === "clients") {
    renderPatientBoard(insights.enrichedPatients);
    return;
  }

  if (page === "tasks") {
    renderTaskTable(insights.enrichedPatients);
    return;
  }

  if (page === "followups") {
    renderAutomationFeed(data);
    return;
  }

  if (page === "retention") {
    renderRetentionViews(insights);
    return;
  }

  if (page === "live") {
    renderLiveViews(insights.enrichedPatients);
  }
}

boot().catch((error) => {
  document.body.innerHTML = `<pre>No fue posible cargar la pagina.\n${error.message}</pre>`;
});
