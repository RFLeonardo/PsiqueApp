const TODAY = "2026-04-10";

const patients = [
  {
    id: "p-001",
    name: "Laura Mendoza",
    therapist: "Dra. Sofia Ramirez",
    contactChannel: "WhatsApp",
    phone: "+57 300 555 0101",
    riskLevel: "medium",
    nextSession: "2026-03-29",
    carePlan: "Ansiedad generalizada",
    preferredCheckInTime: "08:30",
    tasks: [
      {
        id: "t-001",
        title: "Registrar pensamientos automaticos",
        description: "Completar 1 registro diario durante 5 dias.",
        dueDate: "2026-03-27",
        status: "pending"
      },
      {
        id: "t-002",
        title: "Ejercicio de respiracion 4-6",
        description: "Realizar el ejercicio dos veces al dia.",
        dueDate: "2026-03-28",
        status: "in_progress"
      }
    ],
    wellbeingEntries: [
      { date: "2026-03-23", score: 6, mood: "estable", note: "Me senti mas tranquila." },
      { date: "2026-03-25", score: 5, mood: "alerta", note: "Dormi poco y estuve irritable." },
      { date: "2026-03-26", score: 4, mood: "bajo", note: "Tuve mucha rumiacion en la noche." }
    ]
  },
  {
    id: "p-002",
    name: "Camilo Torres",
    therapist: "Dra. Sofia Ramirez",
    contactChannel: "Email",
    phone: "camilo@example.com",
    riskLevel: "low",
    nextSession: "2026-04-01",
    carePlan: "Habitos y autoestima",
    preferredCheckInTime: "18:00",
    tasks: [
      {
        id: "t-003",
        title: "Caminar 20 minutos",
        description: "Caminar despues del trabajo 4 veces por semana.",
        dueDate: "2026-03-27",
        status: "pending"
      }
    ],
    wellbeingEntries: [
      { date: "2026-03-20", score: 7, mood: "bien", note: "Tuve energia durante el dia." },
      { date: "2026-03-24", score: 8, mood: "positivo", note: "Segui mi rutina con facilidad." }
    ]
  },
  {
    id: "p-003",
    name: "Natalia Perez",
    therapist: "Mg. Juan Herrera",
    contactChannel: "SMS",
    phone: "+57 301 555 0188",
    riskLevel: "high",
    nextSession: "2026-03-28",
    carePlan: "Seguimiento intensivo por episodio depresivo",
    preferredCheckInTime: "07:00",
    tasks: [
      {
        id: "t-004",
        title: "Contactar red de apoyo",
        description: "Enviar un mensaje a una persona de confianza.",
        dueDate: "2026-03-27",
        status: "overdue"
      }
    ],
    wellbeingEntries: [
      { date: "2026-03-24", score: 4, mood: "agotada", note: "Me costo levantarme de la cama." },
      { date: "2026-03-25", score: 3, mood: "muy bajo", note: "No tuve ganas de hablar con nadie." },
      { date: "2026-03-26", score: 2, mood: "critico", note: "Senti desesperanza casi todo el dia." }
    ]
  }
];

function getLatestWellbeing(entries) {
  return [...entries].sort((a, b) => b.date.localeCompare(a.date))[0];
}

function getWellbeingTrend(entries) {
  const ordered = [...entries].sort((a, b) => a.date.localeCompare(b.date));
  if (ordered.length < 2) {
    return "stable";
  }

  const diff = ordered[ordered.length - 1].score - ordered[ordered.length - 2].score;
  if (diff <= -2) return "falling_fast";
  if (diff < 0) return "falling";
  if (diff > 0) return "improving";
  return "stable";
}

function buildPatientSummary(patient) {
  const latestWellbeing = getLatestWellbeing(patient.wellbeingEntries);
  const pendingTasks = patient.tasks.filter((task) => task.status !== "done");
  const overdueTasks = pendingTasks.filter((task) => task.dueDate <= TODAY);

  return {
    id: patient.id,
    name: patient.name,
    therapist: patient.therapist,
    contactChannel: patient.contactChannel,
    contact: patient.phone,
    riskLevel: patient.riskLevel,
    carePlan: patient.carePlan,
    nextSession: patient.nextSession,
    preferredCheckInTime: patient.preferredCheckInTime,
    pendingTasks,
    overdueTasks,
    latestWellbeing,
    wellbeingTrend: getWellbeingTrend(patient.wellbeingEntries)
  };
}

function buildAutomationForPatient(patient) {
  const summary = buildPatientSummary(patient);
  const automations = [];

  if (summary.pendingTasks.length > 0) {
    automations.push({
      type: "task_follow_up",
      channel: summary.contactChannel,
      scheduledFor: `${TODAY}T${summary.preferredCheckInTime}:00`,
      urgency: summary.overdueTasks.length > 0 ? "high" : "normal",
      message:
        summary.overdueTasks.length > 0
          ? `Hola ${summary.name}, hoy queremos ayudarte a retomar ${summary.overdueTasks[0].title}. Responde 1 si ya la hiciste, 2 si necesitas ayuda o 3 si quieres hablar con tu terapeuta.`
          : `Hola ${summary.name}, este es un recordatorio amable de tu tarea "${summary.pendingTasks[0].title}". Si quieres, puedes responder con tu avance en una frase.`
    });
  }

  automations.push({
    type: "wellbeing_survey",
    channel: summary.contactChannel,
    scheduledFor: `${TODAY}T${summary.preferredCheckInTime}:00`,
    urgency: summary.riskLevel === "high" ? "high" : "normal",
    message: "Encuesta breve: del 1 al 10, como te sientes hoy? Puedes agregar una palabra sobre tu estado emocional y si lograste avanzar en tus tareas."
  });

  if (summary.latestWellbeing.score <= 3 || summary.wellbeingTrend === "falling_fast") {
    automations.push({
      type: "clinical_alert",
      channel: "Dashboard clinico",
      scheduledFor: `${TODAY}T${summary.preferredCheckInTime}:00`,
      urgency: "critical",
      message: `Alerta para ${summary.therapist}: ${summary.name} presenta un puntaje reciente de ${summary.latestWellbeing.score}/10 y tendencia descendente. Conviene revisar contacto prioritario y adelantar intervencion.`
    });
  }

  return automations;
}

function buildDashboard() {
  const summaries = patients.map(buildPatientSummary);
  const automations = patients.flatMap((patient) =>
    buildAutomationForPatient(patient).map((item) => ({
      patientId: patient.id,
      patientName: patient.name,
      ...item
    }))
  );

  return {
    today: TODAY,
    stats: {
      totalPatients: patients.length,
      pendingTasks: summaries.reduce((total, patient) => total + patient.pendingTasks.length, 0),
      highRiskPatients: summaries.filter((patient) => patient.riskLevel === "high").length,
      scheduledMessages: automations.length
    },
    patients: summaries,
    automations
  };
}

function buildOverview() {
  const summaries = patients.map(buildPatientSummary);
  const negativeResponses = summaries.filter((patient) => patient.latestWellbeing.score <= 4);
  const mediumRiskSignals = summaries.filter(
    (patient) => patient.latestWellbeing.score <= 5 || patient.overdueTasks.length > 0
  );

  return {
    today: TODAY,
    stats: {
      totalPatients: summaries.length,
      pendingTasks: summaries.reduce((total, patient) => total + patient.pendingTasks.length, 0),
      highRiskPatients: summaries.filter((patient) => patient.riskLevel === "high").length,
      negativeSurveyReports: negativeResponses.length,
      scheduledMessages: patients.reduce((total, patient) => total + buildAutomationForPatient(patient).length, 0),
      avgWellbeing: Number(
        (
          summaries.reduce((total, patient) => total + patient.latestWellbeing.score, 0) / summaries.length
        ).toFixed(1)
      )
    },
    alerts: negativeResponses.map((patient, index) => ({
      id: `alert-${index + 1}`,
      severity: patient.latestWellbeing.score <= 3 ? "critical" : "high",
      segment: patient.riskLevel === "high" ? "Seguimiento intensivo" : "Seguimiento estandar",
      therapist: patient.therapist,
      summary:
        patient.latestWellbeing.score <= 3
          ? "Se detecto una respuesta de bienestar muy baja en la ultima encuesta."
          : "Se detecto una respuesta de bienestar por debajo del umbral esperado.",
      recommendation:
        patient.overdueTasks.length > 0
          ? "Revisar respuesta, validar adherencia a tareas y considerar contacto prioritario."
          : "Revisar respuesta y valorar si hace falta adelantar intervencion."
    })),
    earlySignals: {
      mediumRiskSignals: mediumRiskSignals.length,
      stablePatients: summaries.filter((patient) => patient.latestWellbeing.score >= 6).length,
      fallingTrendPatients: summaries.filter((patient) => patient.wellbeingTrend.includes("falling")).length
    }
  };
}

module.exports = {
  TODAY,
  patients,
  buildPatientSummary,
  buildAutomationForPatient,
  buildDashboard,
  buildOverview
};
