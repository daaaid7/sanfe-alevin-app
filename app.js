let teams = [{"name": "CLUB ATLETICO ARJONILLA", "played": 10, "won": 9, "drawn": 1, "lost": 0, "points": 28, "form": "GGGGE", "sanfe": false}, {"name": "ASOC.DVA. LOPERA", "played": 11, "won": 9, "drawn": 0, "lost": 2, "points": 27, "form": "GGPGG", "sanfe": false}, {"name": "URGAVONA C.F.", "played": 10, "won": 8, "drawn": 1, "lost": 1, "points": 25, "form": "GGPGG", "sanfe": false}, {"name": "C.D. ATLETICO MENGIBAR", "played": 10, "won": 8, "drawn": 0, "lost": 2, "points": 24, "form": "GGGPG", "sanfe": false}, {"name": "C.D. UTICA", "played": 10, "won": 7, "drawn": 2, "lost": 1, "points": 23, "form": "GGGGE", "sanfe": false}, {"name": "VILLARGORDO C.F.", "played": 10, "won": 6, "drawn": 1, "lost": 3, "points": 19, "form": "GPGPP", "sanfe": false}, {"name": "RECREATIVO DE BAILEN C.F. \"B\"", "played": 11, "won": 3, "drawn": 1, "lost": 7, "points": 10, "form": "PPGEG", "sanfe": false}, {"name": "CLUB DEPORTIVO COLEGIO ALTOCASTILLO", "played": 10, "won": 3, "drawn": 0, "lost": 7, "points": 9, "form": "PPPPP", "sanfe": false}, {"name": "CLUB DEPORTIVO ATLÉTICO BAILÉN 1808", "played": 10, "won": 2, "drawn": 1, "lost": 7, "points": 7, "form": "GEPPG", "sanfe": false}, {"name": "CLUB DEPORTIVO JAEN 2021 \"B\"", "played": 10, "won": 2, "drawn": 1, "lost": 7, "points": 7, "form": "PPGEG", "sanfe": false}, {"name": "C.D. JABALQUINTO", "played": 10, "won": 2, "drawn": 0, "lost": 8, "points": 6, "form": "PPPPP", "sanfe": false}, {"name": "SAN FELIPE U.D. C.D. \"B\"", "played": 10, "won": 1, "drawn": 2, "lost": 7, "points": 5, "form": "PPEPP", "sanfe": true, "short": "SF"}, {"name": "ATLETICO JAEN F.C.", "played": 10, "won": 1, "drawn": 0, "lost": 9, "points": 3, "form": "PPPGP", "sanfe": false}];
let standingsRound = 11;

let results = [];

function loadSaved(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback;
  } catch {
    return fallback;
  }
}

function saveData(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    return;
  }
  if ((sharedStateInitialized || coachMode) && !applyingSharedState && key.startsWith("sanfe.") && key !== "sanfe.attendanceEndpoint" && key !== "sanfe.sharedEndpoint") {
    queueSharedStateSave();
  }
}

const players = loadSaved("sanfe.players", [
  { number: 1, name: "Diego Martín", role: "Portero", position: "Porteros", initials: "DM" },
  { number: 13, name: "Álvaro Cano", role: "Portero", position: "Porteros", initials: "AC" },
  { number: 2, name: "Sergio Lara", role: "Lateral derecho", position: "Defensas", initials: "SL" },
  { number: 4, name: "Pablo Moreno", role: "Defensa central", position: "Defensas", initials: "PM" },
  { number: 5, name: "Iván Torres", role: "Defensa central", position: "Defensas", initials: "IT" },
  { number: 3, name: "Hugo Vidal", role: "Lateral izquierdo", position: "Defensas", initials: "HV" },
  { number: 6, name: "Adrián Gil", role: "Mediocentro", position: "Centrocampistas", initials: "AG" },
  { number: 8, name: "Marcos Ruiz", role: "Centrocampista", position: "Centrocampistas", initials: "MR" },
  { number: 10, name: "Nico Vega", role: "Mediapunta", position: "Centrocampistas", initials: "NV" },
  { number: 7, name: "Leo Campos", role: "Extremo derecho", position: "Delanteros", initials: "LC" },
  { number: 9, name: "Javi Santos", role: "Delantero centro", position: "Delanteros", initials: "JS" },
  { number: 11, name: "Eric Molina", role: "Extremo izquierdo", position: "Delanteros", initials: "EM", injured: true },
]);

const attendanceRecords = loadSaved("sanfe.attendanceRecords", {});
const fixedCalendarEvents = loadSaved("sanfe.fixedCalendarEvents", {
  nextTraining: { title: "Entrenamiento de equipo", type: "Entrenamiento", date: "2026-10-07", venue: "Jaén - Jamarguillo", active: true },
  tacticsTraining: { title: "Entrenamiento · Táctica", type: "Entrenamiento", date: "2026-10-09", venue: "Jaén - Jamarguillo", active: true },
  nextMatch: { title: "", type: "Partido", date: localDateKey(), time: "", venue: "", active: false, official: true },
});
const trainingSchedule = fixedCalendarEvents.nextTraining;
let attendanceSession = loadSaved("sanfe.attendanceSession", trainingSchedule.date);
let attendanceEndpointUrl = loadSaved("sanfe.attendanceEndpoint", "");
let sharedEndpointUrl = loadSaved("sanfe.sharedEndpoint", attendanceEndpointUrl);
let attendanceFeedback = "";
let attendanceSubmissionInProgress = false;
const attendanceSheetUrl = "https://docs.google.com/spreadsheets/d/17zKX5UQtnNfV9UsbxblF8dekFOkySxBz7SIU6rTXMxk/edit?usp=sharing";
const calendarEvents = loadSaved("sanfe.events", []);
let officialMatches = [{"round": 1, "date": "2026-09-13", "home": "CLUB DEPORTIVO COLEGIO ALTOCASTILLO", "away": "CLUB DEPORTIVO JAEN 2021 \"B\"", "homeScore": 4, "awayScore": 2}, {"round": 1, "date": "2026-09-13", "home": "CLUB ATLETICO ARJONILLA", "away": "SAN FELIPE U.D. C.D. \"B\"", "homeScore": 1, "awayScore": 0}, {"round": 1, "date": "2026-09-13", "home": "C.D. JABALQUINTO", "away": "RECREATIVO DE BAILEN C.F. \"B\"", "homeScore": 2, "awayScore": 1}, {"round": 1, "date": "2026-09-13", "home": "ASOC.DVA. LOPERA", "away": "C.D. ATLETICO MENGIBAR", "homeScore": 5, "awayScore": 3}, {"round": 1, "date": "2026-09-13", "home": "VILLARGORDO C.F.", "away": "CLUB DEPORTIVO ATLÉTICO BAILÉN 1808", "homeScore": 10, "awayScore": 3}, {"round": 1, "date": "2026-09-13", "home": "URGAVONA C.F.", "away": "C.D. UTICA", "homeScore": 6, "awayScore": 6}, {"round": 2, "date": "2026-09-20", "home": "SAN FELIPE U.D. C.D. \"B\"", "away": "CLUB DEPORTIVO COLEGIO ALTOCASTILLO", "homeScore": 2, "awayScore": 1}, {"round": 2, "date": "2026-09-20", "home": "CLUB DEPORTIVO JAEN 2021 \"B\"", "away": "VILLARGORDO C.F.", "homeScore": 0, "awayScore": 6}, {"round": 2, "date": "2026-09-20", "home": "CLUB ATLETICO ARJONILLA", "away": "RECREATIVO DE BAILEN C.F. \"B\"", "homeScore": 6, "awayScore": 3}, {"round": 2, "date": "2026-09-20", "home": "ATLETICO JAEN F.C.", "away": "C.D. JABALQUINTO", "homeScore": 5, "awayScore": 6}, {"round": 2, "date": "2026-09-20", "home": "URGAVONA C.F.", "away": "CLUB DEPORTIVO ATLÉTICO BAILÉN 1808", "homeScore": 10, "awayScore": 2}, {"round": 2, "date": "2026-09-20", "home": "C.D. UTICA", "away": "ASOC.DVA. LOPERA", "homeScore": 8, "awayScore": 1}, {"round": 3, "date": "2026-09-27", "home": "ASOC.DVA. LOPERA", "away": "CLUB DEPORTIVO ATLÉTICO BAILÉN 1808", "homeScore": 9, "awayScore": 2}, {"round": 3, "date": "2026-09-27", "home": "CLUB ATLETICO ARJONILLA", "away": "ATLETICO JAEN F.C.", "homeScore": 1, "awayScore": 1}, {"round": 3, "date": "2026-09-27", "home": "CLUB DEPORTIVO COLEGIO ALTOCASTILLO", "away": "RECREATIVO DE BAILEN C.F. \"B\"", "homeScore": 6, "awayScore": 8}, {"round": 3, "date": "2026-09-27", "home": "VILLARGORDO C.F.", "away": "SAN FELIPE U.D. C.D. \"B\"", "homeScore": 1, "awayScore": 1}, {"round": 3, "date": "2026-09-27", "home": "C.D. ATLETICO MENGIBAR", "away": "C.D. UTICA", "homeScore": 4, "awayScore": 2}, {"round": 3, "date": "2026-09-27", "home": "URGAVONA C.F.", "away": "CLUB DEPORTIVO JAEN 2021 \"B\"", "homeScore": 9, "awayScore": 3}, {"round": 4, "date": "2026-10-04", "home": "CLUB DEPORTIVO JAEN 2021 \"B\"", "away": "ASOC.DVA. LOPERA", "homeScore": 2, "awayScore": 9}, {"round": 4, "date": "2026-10-04", "home": "C.D. JABALQUINTO", "away": "CLUB ATLETICO ARJONILLA", "homeScore": 3, "awayScore": 5}, {"round": 4, "date": "2026-10-04", "home": "C.D. ATLETICO MENGIBAR", "away": "CLUB DEPORTIVO ATLÉTICO BAILÉN 1808", "homeScore": 10, "awayScore": 2}, {"round": 4, "date": "2026-10-04", "home": "ATLETICO JAEN F.C.", "away": "CLUB DEPORTIVO COLEGIO ALTOCASTILLO", "homeScore": 2, "awayScore": 12}, {"round": 4, "date": "2026-10-04", "home": "SAN FELIPE U.D. C.D. \"B\"", "away": "URGAVONA C.F.", "homeScore": 4, "awayScore": 6}, {"round": 4, "date": "2026-10-04", "home": "VILLARGORDO C.F.", "away": "RECREATIVO DE BAILEN C.F. \"B\"", "homeScore": 6, "awayScore": 3}, {"round": 5, "date": "2026-10-18", "home": "C.D. UTICA", "away": "CLUB DEPORTIVO ATLÉTICO BAILÉN 1808", "homeScore": 13, "awayScore": 3}, {"round": 5, "date": "2026-10-18", "home": "URGAVONA C.F.", "away": "RECREATIVO DE BAILEN C.F. \"B\"", "homeScore": 6, "awayScore": 1}, {"round": 5, "date": "2026-10-18", "home": "C.D. ATLETICO MENGIBAR", "away": "CLUB DEPORTIVO JAEN 2021 \"B\"", "homeScore": 6, "awayScore": 1}, {"round": 5, "date": "2026-10-18", "home": "ASOC.DVA. LOPERA", "away": "SAN FELIPE U.D. C.D. \"B\"", "homeScore": 10, "awayScore": 0}, {"round": 5, "date": "2026-10-18", "home": "VILLARGORDO C.F.", "away": "ATLETICO JAEN F.C.", "homeScore": 13, "awayScore": 4}, {"round": 5, "date": "2026-10-18", "home": "CLUB DEPORTIVO COLEGIO ALTOCASTILLO", "away": "C.D. JABALQUINTO", "homeScore": 7, "awayScore": 4}, {"round": 6, "date": "2026-10-25", "home": "SAN FELIPE U.D. C.D. \"B\"", "away": "C.D. ATLETICO MENGIBAR", "homeScore": 0, "awayScore": 6}, {"round": 6, "date": "2026-10-25", "home": "ATLETICO JAEN F.C.", "away": "URGAVONA C.F.", "homeScore": 5, "awayScore": 0}, {"round": 6, "date": "2026-10-25", "home": "CLUB ATLETICO ARJONILLA", "away": "CLUB DEPORTIVO COLEGIO ALTOCASTILLO", "homeScore": 7, "awayScore": 2}, {"round": 6, "date": "2026-10-25", "home": "CLUB DEPORTIVO JAEN 2021 \"B\"", "away": "C.D. UTICA", "homeScore": 6, "awayScore": 10}, {"round": 6, "date": "2026-10-25", "home": "C.D. JABALQUINTO", "away": "VILLARGORDO C.F.", "homeScore": 3, "awayScore": 6}, {"round": 6, "date": "2026-10-25", "home": "RECREATIVO DE BAILEN C.F. \"B\"", "away": "ASOC.DVA. LOPERA", "homeScore": 4, "awayScore": 8}, {"round": 7, "date": "2026-11-02", "home": "ASOC.DVA. LOPERA", "away": "ATLETICO JAEN F.C.", "homeScore": 9, "awayScore": 0}, {"round": 7, "date": "2026-11-02", "home": "CLUB DEPORTIVO JAEN 2021 \"B\"", "away": "CLUB DEPORTIVO ATLÉTICO BAILÉN 1808", "homeScore": 4, "awayScore": 5}, {"round": 7, "date": "2026-11-02", "home": "VILLARGORDO C.F.", "away": "CLUB ATLETICO ARJONILLA", "homeScore": 1, "awayScore": 4}, {"round": 7, "date": "2026-11-02", "home": "C.D. UTICA", "away": "SAN FELIPE U.D. C.D. \"B\"", "homeScore": 10, "awayScore": 3}, {"round": 7, "date": "2026-11-02", "home": "C.D. ATLETICO MENGIBAR", "away": "RECREATIVO DE BAILEN C.F. \"B\"", "homeScore": 4, "awayScore": 1}, {"round": 7, "date": "2026-11-02", "home": "URGAVONA C.F.", "away": "C.D. JABALQUINTO", "homeScore": 8, "awayScore": 3}, {"round": 8, "date": "2026-11-08", "home": "CLUB ATLETICO ARJONILLA", "away": "URGAVONA C.F.", "homeScore": 3, "awayScore": 2}, {"round": 8, "date": "2026-11-08", "home": "CLUB DEPORTIVO COLEGIO ALTOCASTILLO", "away": "VILLARGORDO C.F.", "homeScore": 3, "awayScore": 0}, {"round": 8, "date": "2026-11-08", "home": "ASOC.DVA. LOPERA", "away": "C.D. JABALQUINTO", "homeScore": 9, "awayScore": 1}, {"round": 8, "date": "2026-11-08", "home": "C.D. ATLETICO MENGIBAR", "away": "ATLETICO JAEN F.C.", "homeScore": 1, "awayScore": 3}, {"round": 8, "date": "2026-11-08", "home": "SAN FELIPE U.D. C.D. \"B\"", "away": "CLUB DEPORTIVO ATLÉTICO BAILÉN 1808", "homeScore": 3, "awayScore": 3}, {"round": 8, "date": "2026-11-08", "home": "RECREATIVO DE BAILEN C.F. \"B\"", "away": "C.D. UTICA", "homeScore": 4, "awayScore": 5}, {"round": 9, "date": "2026-11-15", "home": "CLUB DEPORTIVO JAEN 2021 \"B\"", "away": "SAN FELIPE U.D. C.D. \"B\"", "homeScore": 5, "awayScore": 1}, {"round": 9, "date": "2026-11-15", "home": "C.D. UTICA", "away": "ATLETICO JAEN F.C.", "homeScore": 1, "awayScore": 2}, {"round": 9, "date": "2026-11-15", "home": "C.D. ATLETICO MENGIBAR", "away": "C.D. JABALQUINTO", "homeScore": 7, "awayScore": 6}, {"round": 9, "date": "2026-11-15", "home": "URGAVONA C.F.", "away": "CLUB DEPORTIVO COLEGIO ALTOCASTILLO", "homeScore": 11, "awayScore": 4}, {"round": 9, "date": "2026-11-15", "home": "CLUB DEPORTIVO ATLÉTICO BAILÉN 1808", "away": "RECREATIVO DE BAILEN C.F. \"B\"", "homeScore": 2, "awayScore": 5}, {"round": 9, "date": "2026-11-15", "home": "ASOC.DVA. LOPERA", "away": "CLUB ATLETICO ARJONILLA", "homeScore": 0, "awayScore": 1}, {"round": 10, "date": "2026-11-22", "home": "ATLETICO JAEN F.C.", "away": "CLUB DEPORTIVO ATLÉTICO BAILÉN 1808", "homeScore": 9, "awayScore": 4}, {"round": 10, "date": "2026-11-22", "home": "CLUB ATLETICO ARJONILLA", "away": "C.D. ATLETICO MENGIBAR", "homeScore": 4, "awayScore": 2}, {"round": 10, "date": "2026-11-22", "home": "CLUB DEPORTIVO COLEGIO ALTOCASTILLO", "away": "ASOC.DVA. LOPERA", "homeScore": 4, "awayScore": 5}, {"round": 10, "date": "2026-11-22", "home": "RECREATIVO DE BAILEN C.F. \"B\"", "away": "CLUB DEPORTIVO JAEN 2021 \"B\"", "homeScore": 2, "awayScore": 2}, {"round": 10, "date": "2026-11-22", "home": "VILLARGORDO C.F.", "away": "URGAVONA C.F.", "homeScore": 2, "awayScore": 6}, {"round": 10, "date": "2026-11-22", "home": "C.D. UTICA", "away": "C.D. JABALQUINTO", "homeScore": 8, "awayScore": 5}, {"round": 11, "date": "2026-11-29", "home": "CLUB DEPORTIVO JAEN 2021 \"B\"", "away": "ATLETICO JAEN F.C.", "homeScore": 21, "awayScore": 3}, {"round": 11, "date": "2026-11-29", "home": "C.D. UTICA", "away": "CLUB ATLETICO ARJONILLA", "homeScore": 3, "awayScore": 3}, {"round": 11, "date": "2026-11-29", "home": "ASOC.DVA. LOPERA", "away": "VILLARGORDO C.F.", "homeScore": 5, "awayScore": 2}, {"round": 11, "date": "2026-11-29", "home": "C.D. ATLETICO MENGIBAR", "away": "CLUB DEPORTIVO COLEGIO ALTOCASTILLO", "homeScore": 5, "awayScore": 1}, {"round": 11, "date": "2026-11-29", "home": "SAN FELIPE U.D. C.D. \"B\"", "away": "RECREATIVO DE BAILEN C.F. \"B\"", "homeScore": 0, "awayScore": 8}, {"round": 11, "date": "2026-11-29", "home": "CLUB DEPORTIVO ATLÉTICO BAILÉN 1808", "away": "C.D. JABALQUINTO", "homeScore": 7, "awayScore": 6}, {"round": 12, "date": "2026-12-13", "home": "ATLETICO JAEN F.C.", "away": "SAN FELIPE U.D. C.D. \"B\""}, {"round": 12, "date": "2026-12-13", "home": "C.D. JABALQUINTO", "away": "CLUB DEPORTIVO JAEN 2021 \"B\""}, {"round": 12, "date": "2026-12-13", "home": "CLUB ATLETICO ARJONILLA", "away": "CLUB DEPORTIVO ATLÉTICO BAILÉN 1808"}, {"round": 12, "date": "2026-12-13", "home": "CLUB DEPORTIVO COLEGIO ALTOCASTILLO", "away": "C.D. UTICA"}, {"round": 12, "date": "2026-12-13", "home": "VILLARGORDO C.F.", "away": "C.D. ATLETICO MENGIBAR"}, {"round": 12, "date": "2026-12-13", "home": "URGAVONA C.F.", "away": "ASOC.DVA. LOPERA"}, {"round": 13, "date": "2026-12-20", "home": "RECREATIVO DE BAILEN C.F. \"B\"", "away": "ATLETICO JAEN F.C."}, {"round": 13, "date": "2026-12-20", "home": "SAN FELIPE U.D. C.D. \"B\"", "away": "C.D. JABALQUINTO"}, {"round": 13, "date": "2026-12-20", "home": "CLUB DEPORTIVO JAEN 2021 \"B\"", "away": "CLUB ATLETICO ARJONILLA"}, {"round": 13, "date": "2026-12-20", "home": "CLUB DEPORTIVO ATLÉTICO BAILÉN 1808", "away": "CLUB DEPORTIVO COLEGIO ALTOCASTILLO"}, {"round": 13, "date": "2026-12-20", "home": "C.D. UTICA", "away": "VILLARGORDO C.F."}, {"round": 13, "date": "2026-12-20", "home": "C.D. ATLETICO MENGIBAR", "away": "URGAVONA C.F."}, {"round": 14, "date": "2027-01-10", "home": "C.D. ATLETICO MENGIBAR", "away": "ASOC.DVA. LOPERA"}, {"round": 14, "date": "2027-01-10", "home": "C.D. UTICA", "away": "URGAVONA C.F."}, {"round": 14, "date": "2027-01-10", "home": "CLUB DEPORTIVO ATLÉTICO BAILÉN 1808", "away": "VILLARGORDO C.F."}, {"round": 14, "date": "2027-01-10", "home": "CLUB DEPORTIVO JAEN 2021 \"B\"", "away": "CLUB DEPORTIVO COLEGIO ALTOCASTILLO"}, {"round": 14, "date": "2027-01-10", "home": "SAN FELIPE U.D. C.D. \"B\"", "away": "CLUB ATLETICO ARJONILLA"}, {"round": 14, "date": "2027-01-10", "home": "RECREATIVO DE BAILEN C.F. \"B\"", "away": "C.D. JABALQUINTO"}, {"round": 15, "date": "2027-01-17", "home": "ASOC.DVA. LOPERA", "away": "C.D. UTICA"}, {"round": 15, "date": "2027-01-17", "home": "CLUB DEPORTIVO ATLÉTICO BAILÉN 1808", "away": "URGAVONA C.F."}, {"round": 15, "date": "2027-01-17", "home": "VILLARGORDO C.F.", "away": "CLUB DEPORTIVO JAEN 2021 \"B\""}, {"round": 15, "date": "2027-01-17", "home": "CLUB DEPORTIVO COLEGIO ALTOCASTILLO", "away": "SAN FELIPE U.D. C.D. \"B\""}, {"round": 15, "date": "2027-01-17", "home": "RECREATIVO DE BAILEN C.F. \"B\"", "away": "CLUB ATLETICO ARJONILLA"}, {"round": 15, "date": "2027-01-17", "home": "C.D. JABALQUINTO", "away": "ATLETICO JAEN F.C."}, {"round": 16, "date": "2027-01-24", "home": "C.D. UTICA", "away": "C.D. ATLETICO MENGIBAR"}, {"round": 16, "date": "2027-01-24", "home": "CLUB DEPORTIVO ATLÉTICO BAILÉN 1808", "away": "ASOC.DVA. LOPERA"}, {"round": 16, "date": "2027-01-24", "home": "CLUB DEPORTIVO JAEN 2021 \"B\"", "away": "URGAVONA C.F."}, {"round": 16, "date": "2027-01-24", "home": "SAN FELIPE U.D. C.D. \"B\"", "away": "VILLARGORDO C.F."}, {"round": 16, "date": "2027-01-24", "home": "RECREATIVO DE BAILEN C.F. \"B\"", "away": "CLUB DEPORTIVO COLEGIO ALTOCASTILLO"}, {"round": 16, "date": "2027-01-24", "home": "ATLETICO JAEN F.C.", "away": "CLUB ATLETICO ARJONILLA"}, {"round": 17, "date": "2027-01-31", "home": "CLUB DEPORTIVO ATLÉTICO BAILÉN 1808", "away": "C.D. ATLETICO MENGIBAR"}, {"round": 17, "date": "2027-01-31", "home": "ASOC.DVA. LOPERA", "away": "CLUB DEPORTIVO JAEN 2021 \"B\""}, {"round": 17, "date": "2027-01-31", "home": "URGAVONA C.F.", "away": "SAN FELIPE U.D. C.D. \"B\""}, {"round": 17, "date": "2027-01-31", "home": "RECREATIVO DE BAILEN C.F. \"B\"", "away": "VILLARGORDO C.F."}, {"round": 17, "date": "2027-01-31", "home": "CLUB DEPORTIVO COLEGIO ALTOCASTILLO", "away": "ATLETICO JAEN F.C."}, {"round": 17, "date": "2027-01-31", "home": "CLUB ATLETICO ARJONILLA", "away": "C.D. JABALQUINTO"}, {"round": 18, "date": "2027-02-07", "home": "CLUB DEPORTIVO ATLÉTICO BAILÉN 1808", "away": "C.D. UTICA"}, {"round": 18, "date": "2027-02-07", "home": "CLUB DEPORTIVO JAEN 2021 \"B\"", "away": "C.D. ATLETICO MENGIBAR"}, {"round": 18, "date": "2027-02-07", "home": "SAN FELIPE U.D. C.D. \"B\"", "away": "ASOC.DVA. LOPERA"}, {"round": 18, "date": "2027-02-07", "home": "RECREATIVO DE BAILEN C.F. \"B\"", "away": "URGAVONA C.F."}, {"round": 18, "date": "2027-02-07", "home": "ATLETICO JAEN F.C.", "away": "VILLARGORDO C.F."}, {"round": 18, "date": "2027-02-07", "home": "C.D. JABALQUINTO", "away": "CLUB DEPORTIVO COLEGIO ALTOCASTILLO"}, {"round": 19, "date": "2027-02-14", "home": "C.D. UTICA", "away": "CLUB DEPORTIVO JAEN 2021 \"B\""}, {"round": 19, "date": "2027-02-14", "home": "C.D. ATLETICO MENGIBAR", "away": "SAN FELIPE U.D. C.D. \"B\""}, {"round": 19, "date": "2027-02-14", "home": "ASOC.DVA. LOPERA", "away": "RECREATIVO DE BAILEN C.F. \"B\""}, {"round": 19, "date": "2027-02-14", "home": "URGAVONA C.F.", "away": "ATLETICO JAEN F.C."}, {"round": 19, "date": "2027-02-14", "home": "VILLARGORDO C.F.", "away": "C.D. JABALQUINTO"}, {"round": 19, "date": "2027-02-14", "home": "CLUB DEPORTIVO COLEGIO ALTOCASTILLO", "away": "CLUB ATLETICO ARJONILLA"}, {"round": 20, "date": "2027-02-21", "home": "CLUB DEPORTIVO ATLÉTICO BAILÉN 1808", "away": "CLUB DEPORTIVO JAEN 2021 \"B\""}, {"round": 20, "date": "2027-02-21", "home": "SAN FELIPE U.D. C.D. \"B\"", "away": "C.D. UTICA"}, {"round": 20, "date": "2027-02-21", "home": "RECREATIVO DE BAILEN C.F. \"B\"", "away": "C.D. ATLETICO MENGIBAR"}, {"round": 20, "date": "2027-02-21", "home": "ATLETICO JAEN F.C.", "away": "ASOC.DVA. LOPERA"}, {"round": 20, "date": "2027-02-21", "home": "C.D. JABALQUINTO", "away": "URGAVONA C.F."}, {"round": 20, "date": "2027-02-21", "home": "CLUB ATLETICO ARJONILLA", "away": "VILLARGORDO C.F."}, {"round": 21, "date": "2027-03-07", "home": "CLUB DEPORTIVO ATLÉTICO BAILÉN 1808", "away": "SAN FELIPE U.D. C.D. \"B\""}, {"round": 21, "date": "2027-03-07", "home": "C.D. UTICA", "away": "RECREATIVO DE BAILEN C.F. \"B\""}, {"round": 21, "date": "2027-03-07", "home": "URGAVONA C.F.", "away": "CLUB ATLETICO ARJONILLA"}, {"round": 21, "date": "2027-03-07", "home": "VILLARGORDO C.F.", "away": "CLUB DEPORTIVO COLEGIO ALTOCASTILLO"}, {"round": 21, "date": "2027-03-07", "home": "ATLETICO JAEN F.C.", "away": "C.D. ATLETICO MENGIBAR"}, {"round": 21, "date": "2027-03-07", "home": "C.D. JABALQUINTO", "away": "ASOC.DVA. LOPERA"}, {"round": 22, "date": "2027-03-14", "home": "SAN FELIPE U.D. C.D. \"B\"", "away": "CLUB DEPORTIVO JAEN 2021 \"B\""}, {"round": 22, "date": "2027-03-14", "home": "RECREATIVO DE BAILEN C.F. \"B\"", "away": "CLUB DEPORTIVO ATLÉTICO BAILÉN 1808"}, {"round": 22, "date": "2027-03-14", "home": "ATLETICO JAEN F.C.", "away": "C.D. UTICA"}, {"round": 22, "date": "2027-03-14", "home": "C.D. JABALQUINTO", "away": "C.D. ATLETICO MENGIBAR"}, {"round": 22, "date": "2027-03-14", "home": "CLUB ATLETICO ARJONILLA", "away": "ASOC.DVA. LOPERA"}, {"round": 22, "date": "2027-03-14", "home": "CLUB DEPORTIVO COLEGIO ALTOCASTILLO", "away": "URGAVONA C.F."}, {"round": 23, "date": "2027-04-04", "home": "CLUB DEPORTIVO JAEN 2021 \"B\"", "away": "RECREATIVO DE BAILEN C.F. \"B\""}, {"round": 23, "date": "2027-04-04", "home": "CLUB DEPORTIVO ATLÉTICO BAILÉN 1808", "away": "ATLETICO JAEN F.C."}, {"round": 23, "date": "2027-04-04", "home": "C.D. JABALQUINTO", "away": "C.D. UTICA"}, {"round": 23, "date": "2027-04-04", "home": "C.D. ATLETICO MENGIBAR", "away": "CLUB ATLETICO ARJONILLA"}, {"round": 23, "date": "2027-04-04", "home": "ASOC.DVA. LOPERA", "away": "CLUB DEPORTIVO COLEGIO ALTOCASTILLO"}, {"round": 23, "date": "2027-04-04", "home": "URGAVONA C.F.", "away": "VILLARGORDO C.F."}, {"round": 24, "date": "2027-04-11", "home": "RECREATIVO DE BAILEN C.F. \"B\"", "away": "SAN FELIPE U.D. C.D. \"B\""}, {"round": 24, "date": "2027-04-11", "home": "ATLETICO JAEN F.C.", "away": "CLUB DEPORTIVO JAEN 2021 \"B\""}, {"round": 24, "date": "2027-04-11", "home": "C.D. JABALQUINTO", "away": "CLUB DEPORTIVO ATLÉTICO BAILÉN 1808"}, {"round": 24, "date": "2027-04-11", "home": "CLUB ATLETICO ARJONILLA", "away": "C.D. UTICA"}, {"round": 24, "date": "2027-04-11", "home": "CLUB DEPORTIVO COLEGIO ALTOCASTILLO", "away": "C.D. ATLETICO MENGIBAR"}, {"round": 24, "date": "2027-04-11", "home": "VILLARGORDO C.F.", "away": "ASOC.DVA. LOPERA"}, {"round": 25, "date": "2027-04-18", "home": "SAN FELIPE U.D. C.D. \"B\"", "away": "ATLETICO JAEN F.C."}, {"round": 25, "date": "2027-04-18", "home": "CLUB DEPORTIVO JAEN 2021 \"B\"", "away": "C.D. JABALQUINTO"}, {"round": 25, "date": "2027-04-18", "home": "CLUB DEPORTIVO ATLÉTICO BAILÉN 1808", "away": "CLUB ATLETICO ARJONILLA"}, {"round": 25, "date": "2027-04-18", "home": "C.D. UTICA", "away": "CLUB DEPORTIVO COLEGIO ALTOCASTILLO"}, {"round": 25, "date": "2027-04-18", "home": "C.D. ATLETICO MENGIBAR", "away": "VILLARGORDO C.F."}, {"round": 25, "date": "2027-04-18", "home": "ASOC.DVA. LOPERA", "away": "URGAVONA C.F."}, {"round": 26, "date": "2027-04-25", "home": "ATLETICO JAEN F.C.", "away": "RECREATIVO DE BAILEN C.F. \"B\""}, {"round": 26, "date": "2027-04-25", "home": "C.D. JABALQUINTO", "away": "SAN FELIPE U.D. C.D. \"B\""}, {"round": 26, "date": "2027-04-25", "home": "CLUB ATLETICO ARJONILLA", "away": "CLUB DEPORTIVO JAEN 2021 \"B\""}, {"round": 26, "date": "2027-04-25", "home": "CLUB DEPORTIVO COLEGIO ALTOCASTILLO", "away": "CLUB DEPORTIVO ATLÉTICO BAILÉN 1808"}, {"round": 26, "date": "2027-04-25", "home": "VILLARGORDO C.F.", "away": "C.D. UTICA"}, {"round": 26, "date": "2027-04-25", "home": "URGAVONA C.F.", "away": "C.D. ATLETICO MENGIBAR"}];
const convocations = loadSaved("sanfe.convocations", {});
const galleryPhotos = loadSaved("sanfe.gallery", []);
let applyingSharedState = false;
let sharedStateSaveTimer;
let sharedStateSaveQueue = Promise.resolve();
let sharedStateUpdatedAt = "";
let sharedStateSaving = false;
let sharedStateHasLocalChanges = false;
let sharedStateInitialized = false;

function localDateKey(date = new Date()) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function addDaysToDateKey(dateKey, days) {
  const date = new Date(`${dateKey}T12:00:00`);
  date.setDate(date.getDate() + days);
  return localDateKey(date);
}

function normalizeUpcomingTrainings() {
  const today = localDateKey();
  let changed = false;
  for (const event of [fixedCalendarEvents.nextTraining, fixedCalendarEvents.tacticsTraining]) {
    if (!event || event.active === false || event.type !== "Entrenamiento") continue;
    while (event.date < today) {
      event.date = addDaysToDateKey(event.date, 7);
      changed = true;
    }
  }
  if (changed) saveData("sanfe.fixedCalendarEvents", fixedCalendarEvents);

  if (!attendanceSession || attendanceSession < today) {
    const nextTraining = [...Object.values(fixedCalendarEvents), ...calendarEvents]
      .filter((event) => event.type === "Entrenamiento" && event.active !== false && event.date >= today)
      .map((event) => event.date)
      .sort()[0];
    attendanceSession = nextTraining || nextAttendanceDate(today);
    saveData("sanfe.attendanceSession", attendanceSession);
    return true;
  }
  return changed;
}

function applyOfficialMatches(matches) {
  if (!Array.isArray(matches) || !matches.length) return false;
  officialMatches = matches;
  const today = localDateKey();
  const nextMatch = matches
    .filter((match) => match.date > today && match.home !== "Descansa" && match.away !== "Descansa")
    .filter((match) => match.home.includes("SAN FELIPE U.D.") || match.away.includes("SAN FELIPE U.D."))
    .sort((left, right) => left.date.localeCompare(right.date) || left.round - right.round)[0];
  const current = fixedCalendarEvents.nextMatch;
  const updated = nextMatch
    ? {
        ...current,
        title: `${nextMatch.home.includes("SAN FELIPE U.D.") ? "San Felipe" : nextMatch.home} vs ${nextMatch.away.includes("SAN FELIPE U.D.") ? "San Felipe" : nextMatch.away}`,
        date: nextMatch.date,
        time: "",
        venue: "Por confirmar",
        round: nextMatch.round,
        active: true,
        official: true,
      }
    : { ...current, active: false, official: true };
  const changed = JSON.stringify(current) !== JSON.stringify(updated);
  if (changed) {
    fixedCalendarEvents.nextMatch = updated;
    saveData("sanfe.fixedCalendarEvents", fixedCalendarEvents);
  }
  return changed;
}

function applyOfficialResults(matches) {
  if (!Array.isArray(matches)) return false;
  const today = localDateKey();
  const updated = matches
    .filter((match) => match.date <= today && Number.isInteger(match.homeScore) && Number.isInteger(match.awayScore))
    .filter((match) => match.home.includes("SAN FELIPE U.D.") || match.away.includes("SAN FELIPE U.D."))
    .sort((left, right) => right.date.localeCompare(left.date) || right.round - left.round)
    .map((match) => {
      const isHome = match.home.includes("SAN FELIPE U.D.");
      const opponent = isHome ? match.away : match.home;
      const goalsFor = isHome ? match.homeScore : match.awayScore;
      const goalsAgainst = isHome ? match.awayScore : match.homeScore;
      const type = goalsFor > goalsAgainst ? "win" : goalsFor === goalsAgainst ? "draw" : "loss";
      return {
        date: new Intl.DateTimeFormat("es-ES", { day: "numeric", month: "short" }).format(new Date(`${match.date}T12:00:00`)).replace(".", ""),
        round: match.round,
        opponent,
        short: opponent.split(/\s+/).map((part) => part[0]).join("").slice(0, 2),
        score: `${goalsFor} — ${goalsAgainst}`,
        status: type === "win" ? "Victoria" : type === "draw" ? "Empate" : "Derrota",
        type,
      };
    });
  const changed = JSON.stringify(results) !== JSON.stringify(updated);
  results = updated;
  return changed;
}

function getActiveConvocation() {
  const match = fixedCalendarEvents.nextMatch;
  if (!match || match.active === false || !match.date) return null;
  if (!convocations[match.date]) {
    convocations[match.date] = {
      matchDate: match.date,
      meetingDate: match.date,
      meetingTime: "",
      futbol7: {},
      futsal: {},
    };
    saveData("sanfe.convocations", convocations);
  }
  return convocations[match.date];
}

function escapeMarkup(value) {
  return String(value ?? "").replace(/[&<>"']/g, (character) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[character]);
}

const navItems = [...document.querySelectorAll(".nav-link")];
const pageContent = document.querySelector("#page-content");
const breadcrumbCurrent = document.querySelector("#breadcrumb-current");
document.querySelector(".nav-count").textContent = players.length;
const modeSwitch = document.querySelector("#mode-switch");
const coachDialog = document.querySelector("#coach-dialog");
const coachForm = document.querySelector("#coach-form");
const editorDialog = document.querySelector("#editor-dialog");
const editorForm = document.querySelector("#editor-form");
const editorFields = document.querySelector("#editor-fields");
let coachMode = false;
let activeView = "clasificacion";
let rosterFilter = "Todos";
let selectedPlayerPhoto;
let calendarMonth = new Date(new Date().getFullYear(), new Date().getMonth(), 1);

const icons = {
  calendar: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/></svg>',
  pin: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/></svg>',
  clock: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
  arrowLeft: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 18-6-6 6-6"/></svg>',
  arrowRight: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg>',
};

function pageHeading(title, subtitle, actions = "") {
  return `<div class="page-heading"><div><span class="eyebrow">CLUB DE FÚTBOL SANFE</span><h1>${title}</h1><p>${subtitle}</p></div>${actions ? `<div class="heading-actions">${actions}</div>` : ""}</div>`;
}

function formatEventDate(date, options = { weekday: "long", day: "numeric", month: "long" }) {
  const formatted = new Intl.DateTimeFormat("es-ES", options).format(new Date(`${date}T12:00:00`));
  return formatted.charAt(0).toUpperCase() + formatted.slice(1);
}

function teamMark(short, sanfe = false) {
  return `<span class="team-mark${sanfe ? " team-mark-sanfe" : ""}">${short}</span>`;
}

function standingsTable() {
  return `<div class="table-wrap"><table class="standings-table"><thead><tr><th>#</th><th>Equipo</th><th>PJ</th><th>G</th><th>E</th><th>P</th><th>Pts</th><th>Forma</th></tr></thead><tbody>${teams.map((team, index) => `<tr class="${team.sanfe ? "is-sanfe" : ""}"><td class="position">${index + 1}</td><td><span class="team-cell">${teamMark(team.short || team.name.split(/\s+/).map((part) => part[0]).join("").slice(0, 2), team.sanfe)}${team.name}</span></td><td>${team.played}</td><td>${team.won}</td><td>${team.drawn}</td><td>${team.lost}</td><td class="points-cell">${team.points}</td><td><span class="form-list">${[...team.form].map((value) => `<span class="form-tag ${value === "G" ? "form-win" : value === "E" ? "form-draw" : "form-loss"}">${value}</span>`).join("")}</span></td></tr>`).join("")}</tbody></table></div>`;
}

function updateStandingsSummary() {
  const sanfe = teams.find((team) => team.sanfe);
  const cards = pageContent.querySelectorAll(".stats-grid .stat-card");
  if (!sanfe || cards.length < 3) return;

  cards[0].querySelector("strong").textContent = `${teams.indexOf(sanfe) + 1}.º`;
  cards[0].querySelector("small").textContent = `Grupo 5 · jornada ${standingsRound}`;
  cards[1].querySelector("strong").textContent = sanfe.points;
  cards[1].querySelector("small").textContent = `en ${sanfe.played} partidos`;
  cards[2].querySelector("strong").textContent = sanfe.won;
  cards[2].querySelector("small").textContent = `${sanfe.drawn} ${sanfe.drawn === 1 ? "empate" : "empates"} · ${sanfe.lost} ${sanfe.lost === 1 ? "derrota" : "derrotas"}`;
  const tableHeading = pageContent.querySelector(".left-column .panel-header h2");
  if (tableHeading) tableHeading.textContent = `Grupo 5 · Jornada ${standingsRound}`;
  const sourceNote = pageContent.querySelector(".source-note");
  if (sourceNote) sourceNote.textContent = location.protocol === "file:"
    ? `Datos RFAF · jornada ${standingsRound}. Esta copia no puede sincronizarse en directo; abre la versión publicada por HTTPS.`
    : "Datos RFAF · sincronización automática con conexión";
}

async function syncStandings() {
  try {
    if (location.protocol === "file:") return;
    const response = await fetch("./standings.json", { cache: "no-store" });
    if (!response.ok) throw new Error(`standings.json respondió ${response.status}`);
    const data = await response.json();
    if (!Array.isArray(data.teams) || !data.teams.some((team) => team.sanfe)) {
      throw new Error("La clasificación recibida no contiene a San Felipe.");
    }
    if (data.teams.some((team) => !Number.isInteger(team.played) || !Number.isInteger(team.points))) {
      throw new Error("La clasificación recibida contiene datos incompletos.");
    }
    teams = data.teams;
    standingsRound = Number(data.round) || standingsRound;
    const fixturesChanged = applyOfficialMatches(data.matches);
    const resultsChanged = applyOfficialResults(data.matches);
    const trainingsChanged = normalizeUpcomingTrainings();
    if (activeView === "clasificacion") renderers.clasificacion();
    else if (activeView === "resultados" && resultsChanged) renderers.resultados();
    else if (activeView === "calendario" && (fixturesChanged || trainingsChanged)) renderers.calendario();
    else if (activeView === "asistencia" && trainingsChanged) renderers.asistencia();
  } catch (error) {
    console.error("No se pudo actualizar la clasificación y los resultados RFAF.", error);
  }
}

function recentResults(limit = 3) {
  return `<div class="recent-list">${results.slice(0, limit).map((result) => `<div class="recent-row"><div class="recent-opponent"><span class="result-chip ${result.type === "draw" ? "draw" : result.type === "loss" ? "loss" : ""}"></span>${teamMark(result.short)}<span class="recent-meta"><strong>${result.opponent}</strong><small>${result.date} · Jornada ${result.round}</small></span></div><strong class="recent-score">${result.score}</strong></div>`).join("")}</div>`;
}

function renderClasificacion() {
  const actions = '<span class="season-pill"><span></span> 4.ª Andaluza Alevín · Grupo 5</span>';
  pageContent.innerHTML = `${pageHeading("Clasificación", "San Felipe U.D. C.D. “B” · Temporada 2026–2027", actions)}<div class="stats-grid"><div class="stat-card"><span>Posición</span><strong>7.º</strong><small>Grupo 5 · jornada 3</small></div><div class="stat-card"><span>Puntos</span><strong>4</strong><small>en 3 partidos</small></div><div class="stat-card"><span>Victorias</span><strong>1</strong><small>1 empate · 1 derrota</small></div><div class="stat-card"><span>Próximo partido</span><strong>03 oct</strong><small>Urgavona C.F. · 12:15</small></div></div><div class="dashboard-grid" style="margin-top:16px"><div class="left-column"><section class="panel"><div class="panel-header"><h2>Grupo 5 · Jornada 3</h2><a href="https://www.rfaf.es/pnfg/NPcd/NFG_VisClasificacion?cod_primaria=1000120&amp;codgrupo=48466321&amp;codcompeticion=48466316" target="_blank" rel="noopener noreferrer">Tabla oficial RFAF ↗</a></div>${standingsTable()}<div class="source-note">Datos de la Real Federación Andaluza de Fútbol · 27 sep 2026</div></section><section class="panel activity-panel"><div class="panel-header"><h2>Lo que pasa en el club</h2><a href="#calendario" data-route="calendario">Ver calendario</a></div><div class="activity-item"><span class="activity-icon">${icons.calendar}</span><div><strong>Entrenamiento de hoy</strong><p>Campo Municipal San Fernando · <time>20:00 h</time></p></div></div><div class="activity-item"><span class="activity-icon">${icons.pin}</span><div><strong>Próximo partido: Urgavona C.F.</strong><p>Sábado, 3 de octubre · <time>12:15 h</time></p></div></div></section></div><div class="right-column"><section class="panel fixture-card"><div class="fixture-top"><span>${icons.calendar} PRÓXIMO PARTIDO</span><span class="matchday-badge">JORNADA 4</span></div><div class="fixture-match"><div class="fixture-team"><span class="fixture-crest home">SF</span><strong>San Felipe</strong></div><div class="fixture-vs">VS<small>SÁB · 12:15</small></div><div class="fixture-team"><span class="fixture-crest">UR</span><strong>Urgavona C.F.</strong></div></div><div class="fixture-bottom"><span>${icons.pin} Campo Municipal · San Fernando</span><strong>EN CASA</strong></div></section><section class="panel"><div class="panel-header"><h2>Últimos resultados</h2><a href="#resultados" data-route="resultados">Ver todos</a></div>${recentResults(3)}</section><a class="team-rfaf-link" href="https://www.rfaf.es/pnfg/NPcd/NFG_VisEquipos?cod_primaria=1000119&amp;Codigo_Equipo=786018" target="_blank" rel="noopener noreferrer">Ficha oficial de San Felipe en RFAF ↗</a></div></div>`;
}

function addEditorField(labelText, name, value, type = "text", options = []) {
  const label = document.createElement("label");
  label.className = "editor-field";
  label.textContent = labelText;
  let control;
  if (type === "select") {
    control = document.createElement("select");
    options.forEach((option) => control.add(new Option(option, option)));
  } else {
    control = document.createElement("input");
    control.type = type;
  }
  control.name = name;
  control.value = value ?? "";
  control.required = true;
  label.append(control);
  editorFields.append(label);
}

function addPlayerPhotoField(player) {
  const field = document.createElement("div");
  field.className = "photo-editor-field";
  const preview = document.createElement("img");
  preview.className = "photo-preview";
  preview.alt = `Foto de ${player.name || "jugador"}`;
  preview.hidden = !player.photo;
  if (player.photo) preview.src = player.photo;
  const placeholder = document.createElement("span");
  placeholder.className = "photo-placeholder";
  placeholder.textContent = player.initials || "SF";
  placeholder.hidden = Boolean(player.photo);
  const fileLabel = document.createElement("label");
  fileLabel.className = "photo-file-label";
  fileLabel.textContent = "Foto del jugador";
  const input = document.createElement("input");
  input.type = "file";
  input.name = "photoFile";
  input.accept = "image/*";
  input.setAttribute("aria-label", "Seleccionar foto del jugador");
  const clearButton = document.createElement("button");
  clearButton.className = "outline-button";
  clearButton.type = "button";
  clearButton.textContent = "Quitar foto";
  clearButton.hidden = !player.photo;
  input.addEventListener("change", async () => {
    const [file] = input.files;
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      input.setCustomValidity("Selecciona un archivo de imagen.");
      input.reportValidity();
      return;
    }
    input.setCustomValidity("");
    try {
      selectedPlayerPhoto = await compressPlayerPhoto(file);
      preview.src = selectedPlayerPhoto;
      preview.hidden = false;
      placeholder.hidden = true;
      clearButton.hidden = false;
    } catch {
      input.setCustomValidity("No se pudo cargar esa imagen.");
      input.reportValidity();
    }
  });
  clearButton.addEventListener("click", () => {
    selectedPlayerPhoto = null;
    preview.removeAttribute("src");
    preview.hidden = true;
    placeholder.hidden = false;
    clearButton.hidden = true;
    input.value = "";
  });
  const previewWrap = document.createElement("span");
  previewWrap.className = "photo-preview-wrap";
  previewWrap.append(preview, placeholder);
  const controls = document.createElement("span");
  controls.className = "photo-picker-controls";
  controls.append(fileLabel, input, clearButton);
  field.append(previewWrap, controls);
  editorFields.append(field);
}

async function compressPlayerPhoto(file, maxDimension = 512, quality = 0.82) {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, maxDimension / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const context = canvas.getContext("2d");
  context.fillStyle = "#ffffff";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return canvas.toDataURL("image/jpeg", quality);
}

function openEditor(type, index = null) {
  if (!coachMode) return;
  editorFields.replaceChildren();
  editorForm.dataset.type = type;
  editorForm.dataset.index = index === null ? "" : String(index);
  if (type === "player") {
    const player = index === null ? { number: 22, name: "", role: "", position: "Defensas", injured: false, gamesPlayed: 0, mvp: false } : players[index];
    document.querySelector("#editor-title").textContent = index === null ? "Añadir jugador" : "Editar jugador";
    addEditorField("Dorsal", "number", player.number, "number");
    addEditorField("Nombre", "name", player.name);
    addEditorField("Posición", "position", player.position, "select", ["Porteros", "Defensas", "Centrocampistas", "Delanteros"]);
    addEditorField("Demarcación", "role", player.role);
    addEditorField("Disponibilidad", "availability", player.injured ? "En recuperación" : "Disponible", "select", ["Disponible", "En recuperación"]);
    addEditorField("Partidos jugados", "gamesPlayed", player.gamesPlayed || 0, "number");
    addPlayerPhotoField(player);
    selectedPlayerPhoto = undefined;
  } else if (type === "fixed-event") {
    const fixedEvent = fixedCalendarEvents[index];
    document.querySelector("#editor-title").textContent = "Editar evento fijado";
    addEditorField("Nombre del evento", "title", fixedEvent.title);
    addEditorField("Fecha", "date", fixedEvent.date, "date");
    addEditorField("Lugar", "venue", fixedEvent.venue);
    if (fixedEvent.type === "Partido") addEditorField("Hora", "time", fixedEvent.time, "time");
  } else {
    const event = index === null ? { title: "", type: "Entrenamiento", date: trainingSchedule.date, location: trainingSchedule.venue } : calendarEvents[index];
    document.querySelector("#editor-title").textContent = index === null ? "Añadir evento" : "Editar evento";
    addEditorField("Nombre del evento", "title", event.title);
    addEditorField("Tipo", "type", event.type, "select", ["Entrenamiento", "Partido", "Otro"]);
    addEditorField("Fecha", "date", event.date, "date");
    addEditorField("Lugar", "location", event.location);
    const typeSelect = editorFields.querySelector('[name="type"]');
    const updateTimeField = () => {
      const timeField = editorFields.querySelector('[name="time"]')?.closest("label");
      if (typeSelect.value === "Entrenamiento") timeField?.remove();
      else if (!timeField) addEditorField("Hora", "time", event.time || "12:00", "time");
    };
    if (event.type !== "Entrenamiento") addEditorField("Hora", "time", event.time || "12:00", "time");
    typeSelect.addEventListener("change", updateTimeField);
  }
  editorDialog.showModal();
}

function renderPlantilla() {
  const filters = ["Todos", "Porteros", "Defensas", "Centrocampistas", "Delanteros"];
  const visiblePlayers = rosterFilter === "Todos" ? players : players.filter((player) => player.position === rosterFilter);
  const leagueGoals = results.reduce((total, result) => total + Number(result.score.split("—")[0]), 0);
  document.querySelector(".nav-count").textContent = players.length;
  const actions = coachMode ? '<button class="solid-button" data-action="add-player">+ Añadir jugador</button>' : "";
  const cards = visiblePlayers.map((player) => {
    const index = players.indexOf(player);
    const avatar = player.photo
      ? `<img class="player-avatar player-photo" src="${player.photo}" alt="Foto de ${player.name}" />`
      : `<span class="player-avatar">${player.initials}</span>`;
    const mvp = player.mvp ? '<span class="mvp-crown" title="MVP" aria-label="MVP">♛</span>' : "";
    const controls = coachMode ? `<div class="player-actions"><button type="button" data-action="edit-player" data-index="${index}">Editar</button><button type="button" data-action="toggle-mvp" data-index="${index}">${player.mvp ? "Quitar MVP" : "Marcar MVP"}</button><button type="button" data-action="remove-player" data-index="${index}">Quitar</button></div>` : "";
    return `<article class="player-card${player.mvp ? " is-mvp" : ""}"><span class="player-status ${player.injured ? "injured" : ""}" title="${player.injured ? "En recuperación" : "Disponible"}"></span><div class="player-topline"><span>${player.position.toUpperCase()}</span><span class="player-number">${String(player.number).padStart(2, "0")}</span></div>${avatar}<h3>${mvp}${player.name}</h3><p>${player.role}${player.injured ? " · En recuperación" : ""}</p><span class="player-games">Partidos jugados: ${Number(player.gamesPlayed) || 0}</span>${controls}</article>`;
  }).join("");
  pageContent.innerHTML = `${pageHeading("La plantilla", `${players.length} jugadores. Un mismo escudo.`, actions)}<div class="stats-grid roster-stats"><div class="stat-card"><span>Jugadores</span><strong>${players.length}</strong><small>equipo Alevín</small></div><div class="stat-card"><span>Goles esta temporada</span><strong>${leagueGoals}</strong><small>en ${results.length} partidos de liga</small></div><div class="stat-card"><span>Disponibles</span><strong>${players.filter((player) => !player.injured).length}</strong><small>${players.filter((player) => player.injured).length} en recuperación</small></div></div><div class="section-heading"><h2>Equipo Alevín</h2><span>Mostrando ${visiblePlayers.length} jugadores</span></div><div class="roster-filters">${filters.map((filter) => `<button class="filter-button ${rosterFilter === filter ? "is-active" : ""}" data-filter="${filter}" aria-pressed="${rosterFilter === filter}">${filter}</button>`).join("")}</div><div class="roster-grid" style="margin-top:13px">${cards}</div>`;
}

function renderConvocatoria() {
  const match = fixedCalendarEvents.nextMatch;
  const convocation = getActiveConvocation();
  const actions = convocation && coachMode
    ? `<div class="convocation-schedule"><label>Fecha de citación<input type="date" data-convocation-date value="${convocation.meetingDate || match.date}" /></label><label>Hora<input type="time" data-convocation-time value="${convocation.meetingTime || ""}" /></label></div>`
    : convocation
      ? `<div class="convocation-meeting"><span>Citados para</span><strong>${formatEventDate(convocation.meetingDate || match.date)} · ${convocation.meetingTime || "Hora por confirmar"}</strong></div>`
      : "";
  if (!convocation) {
    pageContent.innerHTML = `${pageHeading("Convocatoria", "Jugadores llamados para el próximo partido.")}<section class="panel empty-state">No hay un próximo partido programado.</section>`;
    return;
  }

  const section = (key, title) => {
    const entries = convocation[key] || {};
    const calledCount = players.filter((player) => entries[player.number]?.status === "called").length;
    const rows = players.map((player) => {
      const entry = entries[player.number] || {};
      const status = entry.status || "";
      const playerName = escapeMarkup(player.name);
      const reason = escapeMarkup(entry.reason);
      const statusLabel = status === "called" ? "Convocado" : status === "not-called" ? "No convocado" : "Pendiente";
      const decision = coachMode
        ? `<select data-convocation-status data-format="${key}" data-player="${player.number}" aria-label="Estado de ${playerName} para ${title}"><option value="" ${status === "" ? "selected" : ""}>Pendiente</option><option value="called" ${status === "called" ? "selected" : ""}>Convocado</option><option value="not-called" ${status === "not-called" ? "selected" : ""}>No convocado</option></select>${status === "not-called" ? `<input class="convocation-reason" type="text" data-convocation-reason data-format="${key}" data-player="${player.number}" placeholder="Motivo" value="${reason}" aria-label="Motivo de no convocatoria de ${playerName}" />` : ""}`
        : `<span class="convocation-status ${status === "called" ? "is-called" : status === "not-called" ? "is-not-called" : ""}">${statusLabel}</span>${status === "not-called" ? `<small class="convocation-reason-text">${reason || "Motivo no indicado"}</small>` : ""}`;
      return `<div class="convocation-row"><span class="convocation-player"><span class="attendance-avatar">${escapeMarkup(player.initials)}</span><strong>${playerName}</strong><small>${escapeMarkup(player.role)}</small></span><div class="convocation-decision">${decision}</div></div>`;
    }).join("");
    return `<section class="panel convocation-panel"><div class="panel-header"><h2>${title}</h2><span class="season-pill">${calledCount} convocados</span></div><div class="convocation-list">${rows}</div></section>`;
  };

  pageContent.innerHTML = `${pageHeading("Convocatoria", `${match.title} · ${formatEventDate(match.date)}`, actions)}<div class="convocation-grid">${section("futbol7", "Fútbol 7")}${section("futsal", "Fútbol sala")}</div>`;
}

function renderResultados() {
  const counts = results.reduce((summary, result) => {
    summary[result.type] += 1;
    return summary;
  }, { win: 0, draw: 0, loss: 0 });
  const latestRound = results.length ? Math.max(...results.map((result) => result.round)) : 0;
  const latestRoundLabel = latestRound || "--";
  const leaguePoints = teams.find((team) => team.sanfe)?.points || 0;
  pageContent.innerHTML = `${pageHeading("Resultados", "Jornadas disputadas · 4.ª Andaluza Alevín, Grupo 5.", '<a class="outline-button" href="https://www.rfaf.es/pnfg/NPcd/NFG_VisClasificacion?cod_primaria=1000120&amp;codgrupo=48466321&amp;codcompeticion=48466316" target="_blank" rel="noopener noreferrer">Clasificación RFAF ↗</a>')}<div class="stats-grid"><div class="stat-card"><span>Partidos jugados</span><strong>${results.length}</strong><small>de 26 jornadas</small></div><div class="stat-card"><span>Victorias</span><strong>${counts.win}</strong><small>${leaguePoints} puntos en la clasificación</small></div><div class="stat-card"><span>Empates</span><strong>${counts.draw}</strong><small>hasta jornada ${latestRoundLabel}</small></div><div class="stat-card"><span>Derrotas</span><strong>${counts.loss}</strong><small>temporada 2026 / 27</small></div></div><section class="panel section-panel"><div class="panel-header"><h2>Temporada 2026 / 27</h2><span class="season-pill"><span></span> Jornada ${latestRoundLabel} de 26</span></div><div class="results-list">${results.map((result) => `<div class="result-row"><span class="result-date">${result.date} · ${result.round}ª jor.</span><span class="result-club">${teamMark("SF", true)} San Felipe <span class="result-dash">—</span> ${result.opponent} ${teamMark(result.short)}</span><strong class="result-score">${result.score}</strong><span class="result-status ${result.type === "draw" ? "draw" : result.type === "loss" ? "loss" : ""}">${result.status}</span></div>`).join("") || '<div class="empty-state">Todavía no hay resultados publicados por RFAF.</div>'}</div><div class="source-note">Resultados oficiales RFAF · sincronización periódica</div></section>`;
}

function renderGaleria() {
  const uploadControl = coachMode ? '<label class="solid-button gallery-upload"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 16V4m0 0L7 9m5-5 5 5M4 16v4h16v-4"/></svg>Subir fotos<input id="gallery-upload" type="file" accept="image/*" multiple /></label>' : "";
  pageContent.innerHTML = `${pageHeading("Galería", "Fotos del equipo Alevín.", uploadControl)}<div class="gallery-grid" id="gallery-grid"></div>`;
  const gallery = pageContent.querySelector("#gallery-grid");
  if (!galleryPhotos.length) {
    const emptyState = document.createElement("div");
    emptyState.className = "empty-state gallery-empty";
    emptyState.textContent = "La galería está vacía";
    gallery.append(emptyState);
    return;
  }
  galleryPhotos.forEach((photo, index) => {
    const figure = document.createElement("figure");
    figure.className = "gallery-item";
    const image = document.createElement("img");
    image.src = photo.src;
    image.alt = photo.caption || "Foto del equipo Sanfe";
    image.loading = "lazy";
    const caption = document.createElement("figcaption");
    const name = document.createElement("strong");
    name.textContent = photo.caption || "Sanfe";
    const date = document.createElement("time");
    date.textContent = photo.date;
    caption.append(name, date);
    if (coachMode) {
      const removeButton = document.createElement("button");
      removeButton.className = "gallery-remove";
      removeButton.type = "button";
      removeButton.dataset.action = "remove-photo";
      removeButton.dataset.photoIndex = String(index);
      removeButton.textContent = "Quitar";
      removeButton.setAttribute("aria-label", `Quitar foto ${photo.caption || "de Sanfe"}`);
      caption.append(removeButton);
    }
    figure.append(image, caption);
    gallery.append(figure);
  });
}

function renderCalendario() {
  const year = calendarMonth.getFullYear();
  const month = calendarMonth.getMonth();
  const monthName = new Intl.DateTimeFormat("es-ES", { month: "long", year: "numeric" }).format(calendarMonth);
  const firstDay = new Date(year, month, 1).getDay();
  const mondayOffset = (firstDay + 6) % 7;
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const previousDays = new Date(year, month, 0).getDate();
  const eventDays = {};
  const today = localDateKey();
  [...Object.values(fixedCalendarEvents), ...calendarEvents, ...officialMatches.filter((match) => match.home.includes("SAN FELIPE U.D.") || match.away.includes("SAN FELIPE U.D.")).map((match) => ({ ...match, type: "Partido" }))].forEach((event) => {
    if (event.active === false || (event.type === "Partido" ? event.date <= today : event.date < today)) return;
    const eventDate = new Date(`${event.date}T12:00:00`);
    if (eventDate.getFullYear() === year && eventDate.getMonth() === month) eventDays[eventDate.getDate()] = event.type === "Partido" ? "match" : "training";
  });
  const cells = Array.from({ length: 42 }, (_, index) => {
    const day = index - mondayOffset + 1;
    const outsideMonth = day < 1 || day > daysInMonth;
    const number = day < 1 ? previousDays + day : day > daysInMonth ? day - daysInMonth : day;
    const event = outsideMonth ? "" : eventDays[day] || "";
    const now = new Date();
    const today = !outsideMonth && day === now.getDate() && month === now.getMonth() && year === now.getFullYear();
    return `<div class="calendar-day ${outsideMonth ? "muted" : ""} ${today ? "today" : ""} ${event ? `has-event ${event === "match" ? "has-match" : ""}` : ""}">${number}</div>`;
  });
  pageContent.innerHTML = `${pageHeading("Calendario", "Entrenamientos y partidos, todo en su sitio.", '<button class="solid-button" data-action="calendar-subscribe">+ Añadir evento</button>')}<section class="panel section-panel"><div class="panel-header"><h2>Agenda del equipo</h2><div class="calendar-toolbar"><button class="month-arrow" data-month="-1" aria-label="Mes anterior">${icons.arrowLeft}</button><strong>${monthName}</strong><button class="month-arrow" data-month="1" aria-label="Mes siguiente">${icons.arrowRight}</button></div></div><div class="calendar-grid">${["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"].map((day) => `<span class="calendar-weekday">${day}</span>`).join("")}${cells.join("")}</div><div class="calendar-legend"><span><i class="legend-dot"></i>Entrenamiento · 20:00 h</span><span><i class="legend-dot match"></i>Partido · 12:15 h</span></div></section><div class="section-heading"><h2>Próximos eventos</h2><span>Septiembre — octubre 2026</span></div><div class="dashboard-grid"><div class="left-column"><section class="panel"><div class="panel-header"><h2>Martes, 29 de septiembre</h2><span class="season-pill"><span></span> HOY</span></div><div class="recent-list"><div class="recent-row"><div class="recent-opponent"><span class="activity-icon">${icons.clock}</span><span class="recent-meta"><strong>Entrenamiento de equipo</strong><small>Campo Municipal San Fernando</small></span></div><strong class="recent-score">20:00</strong></div></div></section><section class="panel"><div class="panel-header"><h2>Viernes, 2 de octubre</h2><span class="season-pill">ENTRENAMIENTO</span></div><div class="recent-list"><div class="recent-row"><div class="recent-opponent"><span class="activity-icon">${icons.clock}</span><span class="recent-meta"><strong>Entrenamiento · Táctica</strong><small>Campo Municipal San Fernando</small></span></div><strong class="recent-score">20:00</strong></div></div></section></div><div class="right-column"><section class="panel"><div class="panel-header"><h2>Domingo, 4 de octubre</h2></div><div class="recent-list"><div class="recent-row"><div class="recent-opponent"><span class="fixture-crest home">SF</span><span class="recent-meta"><strong>Sanfe vs Atlético Sur</strong><small>Jornada 6 · En casa</small></span></div><strong class="recent-score">11:30</strong></div></div></section></div></div>`;
}

function updateCalendarTools() {
  const addButton = pageContent.querySelector('[data-action="calendar-subscribe"]');
  if (coachMode) {
    addButton.dataset.action = "add-event";
    addButton.textContent = "+ Añadir evento";
  } else {
    addButton.remove();
  }
  const today = localDateKey();
  const upcomingEvents = calendarEvents.filter((event) => event.type === "Partido" ? event.date > today : event.date >= today);
  if (!upcomingEvents.length) return;
  const heading = document.createElement("div");
  heading.className = "section-heading";
  heading.innerHTML = `<h2>Eventos añadidos por el equipo</h2><span>${upcomingEvents.length} eventos</span>`;
  const panel = document.createElement("section");
  panel.className = "panel section-panel calendar-events";
  const list = document.createElement("div");
  list.className = "recent-list";
  upcomingEvents.forEach((event) => {
    const index = calendarEvents.indexOf(event);
    const row = document.createElement("div");
    row.className = "recent-row calendar-event-row";
    const details = document.createElement("div");
    details.className = "recent-opponent";
    const meta = document.createElement("span");
    meta.className = "recent-meta";
    const title = document.createElement("strong");
    title.textContent = event.title;
    const date = document.createElement("small");
    date.textContent = `${new Intl.DateTimeFormat("es-ES", { day: "numeric", month: "short" }).format(new Date(`${event.date}T12:00:00`))} · ${event.type} · ${event.location}`;
    meta.append(title, date);
    details.append(meta);
    row.append(details);
    if (coachMode) {
      const actions = document.createElement("span");
      actions.className = "event-actions";
      actions.innerHTML = `<button type="button" data-action="edit-event" data-index="${index}">Editar</button><button type="button" data-action="remove-event" data-index="${index}">Quitar</button>`;
      row.append(actions);
    }
    const time = document.createElement("strong");
    time.className = "recent-score";
    time.textContent = event.type === "Entrenamiento" ? "" : event.time || "";
    time.hidden = event.type === "Entrenamiento" || !event.time;
    row.append(time);
    list.append(row);
  });
  panel.append(list);
  pageContent.append(heading, panel);
}

function renderAsistencia() {
  const sessionDate = new Intl.DateTimeFormat("es-ES", { weekday: "long", day: "numeric", month: "long" }).format(new Date(`${attendanceSession}T12:00:00`));
  const actions = coachMode ? `<a class="outline-button" href="${attendanceSheetUrl}" target="_blank" rel="noopener noreferrer">Abrir hoja de datos ↗</a>` : "";
  const missingCount = players.filter((player) => !attendanceRecords[`${attendanceSession}:${player.number}`]).length;
  const rows = players.map((player) => {
    const key = `${attendanceSession}:${player.number}`;
    const status = attendanceRecords[key] || "";
    const statusElement = `<span class="attendance-status ${status ? `status-${status.toLowerCase()}` : "status-empty"}">${status || "Sin pasar lista"}</span>`;
    const controls = coachMode ? `<div class="attendance-controls">${["Asiste", "Falta", "Justificado"].map((option) => `<button type="button" class="attendance-choice ${status === option ? "is-selected" : ""}" data-attendance="${player.number}" data-status="${option}" aria-pressed="${status === option}">${option}</button>`).join("")}</div>` : "";
    return `<div class="attendance-row"><div class="attendance-player"><span class="attendance-avatar">${player.initials}</span><span>${player.name}</span></div><span class="attendance-role">${player.role}</span>${statusElement}${controls}</div>`;
  }).join("");
  pageContent.innerHTML = `${pageHeading("Asistencia", "Registro del entrenamiento del equipo Alevín.", actions)}
    <section class="panel section-panel">
      <div class="panel-header"><h2>Entrenamiento · ${sessionDate}</h2><span class="season-pill"><span></span> ENTRENAMIENTO</span></div>
      <div class="attendance-top"><div class="attendance-session"><strong>${trainingSchedule.venue}</strong><span>${coachMode ? "Registro del equipo para esta sesión" : "Registro de asistencia de esta sesión"}</span></div></div>
      <div class="attendance-list">${rows}</div>
      ${coachMode ? `<div class="attendance-confirm"><span class="attendance-feedback" role="status">${attendanceFeedback || (missingCount ? `Faltan ${missingCount} jugadores por marcar` : "Lista completa")}</span><button class="solid-button" type="button" data-action="confirm-attendance" ${missingCount || attendanceSubmissionInProgress ? "disabled" : ""}>${attendanceSubmissionInProgress ? "Guardando..." : "Confirmar"}</button></div>` : ""}
    </section>`;
}

function nextAttendanceDate(currentDate) {
  const now = new Date();
  const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
  const nextScheduledDate = [...Object.values(fixedCalendarEvents), ...calendarEvents]
    .filter((event) => event.type === "Entrenamiento" && event.active !== false && event.date > currentDate && event.date >= today)
    .map((event) => event.date)
    .sort()[0];
  if (nextScheduledDate) return nextScheduledDate;

  const nextDate = new Date(`${currentDate > today ? currentDate : today}T12:00:00`);
  nextDate.setDate(nextDate.getDate() + 7);
  return `${nextDate.getFullYear()}-${String(nextDate.getMonth() + 1).padStart(2, "0")}-${String(nextDate.getDate()).padStart(2, "0")}`;
}

function postSharedRequest(endpoint, payload) {
  return new Promise((resolve, reject) => {
    const nonce = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
    const frame = document.createElement("iframe");
    frame.name = `attendance-submit-${nonce}`;
    frame.hidden = true;
    frame.title = "Confirmación de guardado de asistencia";
    const form = document.createElement("form");
    form.method = "POST";
    form.action = endpoint;
    form.target = frame.name;
    form.hidden = true;
    const payloadField = document.createElement("input");
    payloadField.type = "hidden";
    payloadField.name = "payload";
    payloadField.value = JSON.stringify({ ...payload, nonce });
    form.append(payloadField);

    let timeoutId;
    const cleanup = () => {
      window.clearTimeout(timeoutId);
      window.removeEventListener("message", handleMessage);
      form.remove();
      frame.remove();
    };
    const handleMessage = (event) => {
      if (event.source !== frame.contentWindow) return;
      if (event.origin !== "https://script.google.com" && !event.origin.endsWith(".googleusercontent.com")) return;
      const result = event.data;
      if (result?.type !== "sanfe-attendance-result" && result?.type !== "sanfe-shared-result") return;
      if (result.nonce !== nonce) return;
      cleanup();
      if (result.ok) resolve(result);
      else reject(new Error("Google Sheets no pudo guardar los cambios."));
    };

    window.addEventListener("message", handleMessage);
    timeoutId = window.setTimeout(() => {
      cleanup();
      reject(new Error("No hubo respuesta de Google Sheets. Comprueba la conexión y vuelve a intentarlo."));
    }, 30000);
    document.body.append(frame, form);
    try {
      form.submit();
    } catch {
      cleanup();
      reject(new Error("No se pudo enviar la asistencia a Google Sheets."));
    }
  });
}

async function confirmAttendance(button) {
  if (attendanceSubmissionInProgress) return;
  const missingCount = players.filter((player) => !attendanceRecords[`${attendanceSession}:${player.number}`]).length;
  if (missingCount) {
    attendanceFeedback = `Faltan ${missingCount} jugadores por marcar`;
    renderers.asistencia();
    return;
  }

  if (!await connectSharedState()) {
    attendanceFeedback = "Conecta primero la sincronización compartida";
    renderers.asistencia();
    return;
  }

  attendanceSubmissionInProgress = true;
  button.disabled = true;
  button.textContent = "Guardando...";
  try {
    await postSharedRequest(sharedEndpointUrl, {
      action: "attendance",
      sessionDate: attendanceSession,
      entries: players.map((player) => ({
        number: player.number,
        name: player.name,
        status: attendanceRecords[`${attendanceSession}:${player.number}`],
      })),
    });
    attendanceSubmissionInProgress = false;
    const completedDate = attendanceSession;
    attendanceSession = nextAttendanceDate(completedDate);
    saveData("sanfe.attendanceSession", attendanceSession);
    attendanceFeedback = `Asistencia del ${new Intl.DateTimeFormat("es-ES", { day: "numeric", month: "long" }).format(new Date(`${completedDate}T12:00:00`))} guardada. Siguiente entrenamiento: ${new Intl.DateTimeFormat("es-ES", { day: "numeric", month: "long" }).format(new Date(`${attendanceSession}T12:00:00`))}.`;
    renderers.asistencia();
  } catch (error) {
    attendanceSubmissionInProgress = false;
    attendanceFeedback = error.message;
    renderers.asistencia();
  }
}

function sharedStateSnapshot() {
  return {
    players,
    attendanceRecords,
    fixedCalendarEvents,
    attendanceSession,
    calendarEvents,
    convocations,
    galleryPhotos,
    updatedAt: new Date().toISOString(),
  };
}

function showSharedStatus(message, isError = false) {
  let status = document.querySelector("#shared-sync-status");
  if (!status) {
    status = document.createElement("div");
    status.id = "shared-sync-status";
    status.setAttribute("role", "status");
    status.style.cssText = "position:fixed;right:16px;bottom:16px;z-index:10000;max-width:min(420px,calc(100vw - 32px));padding:12px 16px;border-radius:10px;background:#202820;color:#f5f5f5;box-shadow:0 4px 20px #0005;font:14px/1.4 system-ui";
    document.body.append(status);
  }
  status.textContent = message;
  status.style.border = isError ? "1px solid #d96c60" : "1px solid #71934f";
  status.hidden = false;
  window.clearTimeout(status.hideTimer);
  status.hideTimer = window.setTimeout(() => { status.hidden = true; }, 5000);
}

function queueSharedStateSave() {
  window.clearTimeout(sharedStateSaveTimer);
  sharedStateHasLocalChanges = true;
  sharedStateSaveTimer = window.setTimeout(() => {
    if (applyingSharedState) return;
    if (!sharedEndpointUrl) {
      showSharedStatus("Este cambio solo está en este dispositivo. Conecta la URL compartida de Apps Script para publicarlo.", true);
      return;
    }
    const snapshot = sharedStateSnapshot();
    sharedStateSaving = true;
    sharedStateSaveQueue = sharedStateSaveQueue
      .then(() => postSharedRequest(sharedEndpointUrl, { action: "save-state", state: snapshot }))
      .then(() => {
        sharedStateUpdatedAt = snapshot.updatedAt;
        sharedStateHasLocalChanges = false;
        showSharedStatus("Cambio guardado para todos.");
      })
      .catch((error) => {
        console.error("No se pudieron guardar los cambios compartidos.", error);
        showSharedStatus("No se pudo compartir el cambio. Sigue guardado en este dispositivo; comprueba la conexión e inténtalo de nuevo.", true);
      })
      .finally(() => { sharedStateSaving = false; });
  }, 500);
}

function applySharedState(state) {
  if (!state || typeof state !== "object" || !Array.isArray(state.players) || !Array.isArray(state.calendarEvents)) return false;
  if (!state.fixedCalendarEvents || !state.attendanceRecords || !state.convocations || !Array.isArray(state.galleryPhotos)) return false;
  applyingSharedState = true;
  try {
    players.splice(0, players.length, ...state.players);
    for (const key of Object.keys(attendanceRecords)) delete attendanceRecords[key];
    Object.assign(attendanceRecords, state.attendanceRecords);
    for (const key of Object.keys(fixedCalendarEvents)) delete fixedCalendarEvents[key];
    Object.assign(fixedCalendarEvents, state.fixedCalendarEvents);
    calendarEvents.splice(0, calendarEvents.length, ...state.calendarEvents);
    for (const key of Object.keys(convocations)) delete convocations[key];
    Object.assign(convocations, state.convocations);
    galleryPhotos.splice(0, galleryPhotos.length, ...state.galleryPhotos);
    if (typeof state.attendanceSession === "string") attendanceSession = state.attendanceSession;
    sharedStateUpdatedAt = state.updatedAt || "";
    saveData("sanfe.players", players);
    saveData("sanfe.attendanceRecords", attendanceRecords);
    saveData("sanfe.fixedCalendarEvents", fixedCalendarEvents);
    saveData("sanfe.attendanceSession", attendanceSession);
    saveData("sanfe.events", calendarEvents);
    saveData("sanfe.convocations", convocations);
    saveData("sanfe.gallery", galleryPhotos);
    return true;
  } finally {
    applyingSharedState = false;
  }
}

async function syncSharedState() {
  if (!sharedEndpointUrl || sharedStateSaving || sharedStateHasLocalChanges || document.visibilityState !== "visible") return;
  try {
    const result = await postSharedRequest(sharedEndpointUrl, { action: "load-state" });
    const state = result.state;
    if (!state) {
      sharedStateInitialized = true;
      queueSharedStateSave();
      return;
    }
    if (state.updatedAt && state.updatedAt <= sharedStateUpdatedAt) {
      sharedStateInitialized = true;
      return;
    }
    if (!applySharedState(state)) throw new Error("Los datos compartidos tienen un formato no válido.");
    renderers[activeView]();
    sharedStateInitialized = true;
  } catch (error) {
    console.error("No se pudieron cargar los cambios compartidos.", error);
    if (!sharedStateInitialized) showSharedStatus("No se pudieron cargar los datos compartidos. Comprueba la URL y la conexión.", true);
  }
}

async function connectSharedState() {
  if (!sharedEndpointUrl) {
    const endpoint = window.prompt("Pega la URL del Web App de Apps Script para compartir los cambios con todos:");
    if (!endpoint) return false;
    const normalizedEndpoint = endpoint.trim();
    if (!/^https:\/\/script\.google\.com\/macros\/s\/[^/]+\/exec(?:\?.*)?$/.test(normalizedEndpoint)) {
      showSharedStatus("La URL de Apps Script no es válida.", true);
      return false;
    }
    sharedEndpointUrl = normalizedEndpoint;
    attendanceEndpointUrl = normalizedEndpoint;
    saveData("sanfe.sharedEndpoint", sharedEndpointUrl);
    saveData("sanfe.attendanceEndpoint", attendanceEndpointUrl);
  }
  if (sharedStateHasLocalChanges) {
    sharedStateInitialized = true;
    queueSharedStateSave();
    return true;
  }
  await syncSharedState();
  return true;
}

function updateCalendarFixture() {
  const matchCard = pageContent.querySelector(".right-column .panel");
  if (!matchCard) return;
  const event = fixedCalendarEvents.nextMatch;
  if (event.active === false || !event.date || event.date <= localDateKey()) {
    matchCard.hidden = true;
    return;
  }
  matchCard.hidden = false;
  matchCard.querySelector(".panel-header h2").textContent = formatEventDate(event.date);
  matchCard.querySelector(".recent-meta strong").textContent = event.title;
  matchCard.querySelector(".recent-meta small").textContent = `Jornada ${event.round || "por confirmar"} · ${matchLocationLabel(event)}`;
  const score = matchCard.querySelector(".recent-score");
  score.textContent = event.time || "";
  score.hidden = !event.time;
}

function matchLocationLabel(match) {
  if (match.official) return match.title.startsWith("San Felipe vs ") ? "En casa" : "Fuera de casa";
  return match.venue || "Lugar por confirmar";
}

function updateFixedCalendarCards() {
  const leftPanels = pageContent.querySelectorAll(".left-column .panel");
  const fixedCards = [
    { id: "nextTraining", panel: leftPanels[0] },
    { id: "tacticsTraining", panel: leftPanels[1] },
    { id: "nextMatch", panel: pageContent.querySelector(".right-column .panel") },
  ];
  fixedCards.forEach(({ id, panel }) => {
    if (!panel) return;
    const event = fixedCalendarEvents[id];
    const header = panel.querySelector(".panel-header");
    header.querySelectorAll("[data-fixed-event]").forEach((button) => button.remove());
    header.classList.toggle("has-fixed-actions", coachMode && event.active !== false && !(id === "nextMatch" && event.official));
    if (event.active === false || !event.date || (event.type === "Partido" && event.date <= localDateKey())) {
      panel.hidden = true;
      return;
    }
    panel.hidden = false;
    const title = panel.querySelector(".recent-meta strong");
    const details = panel.querySelector(".recent-meta small");
    const score = panel.querySelector(".recent-score");
    if (header.querySelector("h2")) header.querySelector("h2").textContent = formatEventDate(event.date);
    if (title) title.textContent = event.title;
    if (details) details.textContent = event.venue;
    if (score) {
      const hasTime = event.type === "Partido" && event.time;
      score.textContent = hasTime ? event.time : "";
      score.hidden = !hasTime;
    }
    const badge = header.querySelector(".season-pill");
    if (badge) badge.textContent = id === "nextTraining" ? "PRÓXIMO" : id === "nextMatch" && event.round ? `JORNADA ${event.round}` : event.type.toUpperCase();
    if (coachMode && !(id === "nextMatch" && event.official)) {
      for (const [action, label] of [["edit-fixed-event", "Editar"], ["remove-fixed-event", "Quitar"]]) {
        const button = document.createElement("button");
        button.className = "fixed-event-edit";
        button.type = "button";
        button.dataset.action = action;
        button.dataset.fixedEvent = id;
        button.textContent = label;
        button.setAttribute("aria-label", `${label} ${event.title}`);
        header.append(button);
      }
    }
  });
}

function updateTrainingLabels() {
  const trainingActive = trainingSchedule.active !== false;
  const match = fixedCalendarEvents.nextMatch;
  const matchActive = match.active !== false && Boolean(match.date) && match.date > localDateKey();
  const dateLabel = trainingActive ? formatEventDate(trainingSchedule.date) : "Sin entrenamiento programado";
  const sidebarTraining = document.querySelector(".next-training");
  sidebarTraining.querySelector("strong").textContent = dateLabel;
  sidebarTraining.querySelector("small").textContent = trainingActive ? trainingSchedule.venue : "";
  sidebarTraining.querySelector(".live-dot").hidden = !trainingActive;

  if (activeView === "clasificacion") {
    const activity = pageContent.querySelectorAll(".activity-item")[0];
    if (activity) {
      activity.hidden = !trainingActive;
      activity.querySelector("strong").textContent = trainingSchedule.title;
      activity.querySelector("p").textContent = `${dateLabel} · ${trainingSchedule.venue}`;
    }
    const matchLocation = pageContent.querySelector(".fixture-card .fixture-bottom span");
    const matchActivity = pageContent.querySelectorAll(".activity-item")[1];
    if (matchActivity) matchActivity.hidden = !matchActive;
    if (matchLocation && matchActive) matchLocation.innerHTML = `${icons.pin} ${matchLocationLabel(match)}`;
    if (matchActivity) {
      matchActivity.querySelector("strong").textContent = `Próximo partido: ${match.title}`;
      matchActivity.querySelector("p").textContent = `Jornada ${match.round || "-"} · ${matchLocationLabel(match)} · ${formatEventDate(match.date)} · ${match.time || "Hora por confirmar"}`;
    }
    const matchStat = pageContent.querySelector(".stats-grid .stat-card:last-child");
    if (matchStat) matchStat.hidden = !matchActive;
    if (matchStat) {
      matchStat.querySelector("strong").textContent = new Intl.DateTimeFormat("es-ES", { day: "2-digit", month: "short" }).format(new Date(`${match.date}T12:00:00`));
      matchStat.querySelector("small").textContent = `${match.title.split(" vs ").at(-1)} · ${match.time || "Hora por confirmar"}`;
    }
    const fixture = pageContent.querySelector(".fixture-card");
    if (fixture) fixture.hidden = !matchActive;
    const fixtureTeams = pageContent.querySelectorAll(".fixture-card .fixture-team strong");
    const [homeTeam, awayTeam] = match.title.split(" vs ");
    if (fixtureTeams[0]) fixtureTeams[0].textContent = homeTeam;
    if (fixtureTeams[1]) fixtureTeams[1].textContent = awayTeam || "";
    const fixtureTime = pageContent.querySelector(".fixture-card .fixture-vs small");
    if (fixtureTime) fixtureTime.textContent = `${new Intl.DateTimeFormat("es-ES", { weekday: "short" }).format(new Date(`${match.date}T12:00:00`)).toUpperCase()} · ${match.time || "Hora por confirmar"}`;
    const matchdayBadge = pageContent.querySelector(".fixture-card .matchday-badge");
    if (matchdayBadge) matchdayBadge.textContent = `JORNADA ${match.round || "-"}`;
  }

  if (activeView === "calendario") {
    const trainingLegend = pageContent.querySelector(".calendar-legend .legend-dot")?.parentElement;
    if (trainingLegend) trainingLegend.textContent = "Entrenamiento";
    const matchLegend = pageContent.querySelector(".calendar-legend .legend-dot.match")?.parentElement;
    if (matchLegend) matchLegend.textContent = "Partido oficial";
    const monthLabel = pageContent.querySelector(".section-heading span");
    if (monthLabel) monthLabel.textContent = new Intl.DateTimeFormat("es-ES", { month: "long", year: "numeric" }).format(calendarMonth);
  }

  if (activeView === "asistencia") {
    const venue = pageContent.querySelector(".attendance-session strong");
    if (venue) venue.textContent = trainingActive ? trainingSchedule.venue : "Sin entrenamiento programado";
    const attendanceList = pageContent.querySelector(".attendance-list");
    if (attendanceList) attendanceList.hidden = !trainingActive;
    const heading = pageContent.querySelector(".section-panel .panel-header h2");
    if (heading) heading.textContent = trainingActive ? `Entrenamiento · ${formatEventDate(attendanceSession)}` : "Asistencia";
    const label = pageContent.querySelector(".section-panel .panel-header .season-pill");
    if (label) label.hidden = !trainingActive;
  }
}

const renderers = { clasificacion: () => { renderClasificacion(); updateTrainingLabels(); }, plantilla: renderPlantilla, resultados: renderResultados, convocatoria: renderConvocatoria, calendario: () => { renderCalendario(); updateCalendarFixture(); updateFixedCalendarCards(); updateCalendarTools(); updateTrainingLabels(); }, galeria: renderGaleria, asistencia: () => { renderAsistencia(); updateTrainingLabels(); } };
const viewNames = { clasificacion: "Clasificación", plantilla: "Plantilla", resultados: "Resultados", convocatoria: "Convocatoria", calendario: "Calendario", galeria: "Galería", asistencia: "Asistencia" };

function navigate(view) {
  if (!renderers[view]) return;
  activeView = view;
  navItems.forEach((item) => {
    const selected = item.dataset.view === view;
    item.classList.toggle("is-active", selected);
    if (selected) item.setAttribute("aria-current", "page");
    else item.removeAttribute("aria-current");
  });
  breadcrumbCurrent.textContent = viewNames[view];
  renderers[view]();
}

document.querySelector("#main-nav").addEventListener("click", (event) => {
  const button = event.target.closest("[data-view]");
  if (button) navigate(button.dataset.view);
});

pageContent.addEventListener("click", (event) => {
  const route = event.target.closest("[data-route]");
  if (route) {
    event.preventDefault();
    navigate(route.dataset.route);
    return;
  }
  const filter = event.target.closest("[data-filter]");
  if (filter) {
    rosterFilter = filter.dataset.filter;
    renderPlantilla();
    return;
  }
  const monthButton = event.target.closest("[data-month]");
  if (monthButton) {
    calendarMonth.setMonth(calendarMonth.getMonth() + Number(monthButton.dataset.month));
    renderers.calendario();
    return;
  }
  const attendanceButton = event.target.closest("[data-attendance]");
  if (attendanceButton) {
    if (!coachMode) return;
    const playerNumber = Number(attendanceButton.dataset.attendance);
    attendanceRecords[`${attendanceSession}:${playerNumber}`] = attendanceButton.dataset.status;
    attendanceFeedback = "";
    saveData("sanfe.attendanceRecords", attendanceRecords);
    renderers.asistencia();
    return;
  }
  const action = event.target.closest("[data-action]");
  if (!action) return;
  if (!coachMode) return;
  if (action.dataset.action === "confirm-attendance") {
    confirmAttendance(action);
    return;
  }
  if (action.dataset.action === "remove-photo") {
    const photoIndex = Number(action.dataset.photoIndex);
    if (window.confirm("¿Quitar esta foto de la galería?")) {
      galleryPhotos.splice(photoIndex, 1);
      saveData("sanfe.gallery", galleryPhotos);
      renderGaleria();
    }
    return;
  }
  if (action.dataset.action === "add-player") {
    openEditor("player");
    return;
  }
  if (action.dataset.action === "edit-player") {
    openEditor("player", Number(action.dataset.index));
    return;
  }
  if (action.dataset.action === "toggle-mvp") {
    const player = players[Number(action.dataset.index)];
    player.mvp = !player.mvp;
    saveData("sanfe.players", players);
    renderPlantilla();
    return;
  }
  if (action.dataset.action === "remove-player") {
    if (window.confirm("¿Quitar a este jugador de la plantilla?")) {
      players.splice(Number(action.dataset.index), 1);
      saveData("sanfe.players", players);
      renderPlantilla();
    }
    return;
  }
  if (action.dataset.action === "add-event") {
    openEditor("event");
    return;
  }
  if (action.dataset.action === "edit-fixed-event") {
    openEditor("fixed-event", action.dataset.fixedEvent);
    return;
  }
  if (action.dataset.action === "remove-fixed-event") {
    const fixedEvent = fixedCalendarEvents[action.dataset.fixedEvent];
    if (window.confirm(`¿Quitar “${fixedEvent.title}” del calendario?`)) {
      fixedEvent.active = false;
      saveData("sanfe.fixedCalendarEvents", fixedCalendarEvents);
      renderers.calendario();
    }
    return;
  }
  if (action.dataset.action === "edit-event") {
    openEditor("event", Number(action.dataset.index));
    return;
  }
  if (action.dataset.action === "remove-event") {
    calendarEvents.splice(Number(action.dataset.index), 1);
    saveData("sanfe.events", calendarEvents);
    renderers.calendario();
    return;
  }
});

pageContent.addEventListener("change", async (event) => {
  const convocationField = event.target.closest("[data-convocation-status], [data-convocation-reason], [data-convocation-date], [data-convocation-time]");
  if (convocationField) {
    if (!coachMode) return;
    const convocation = getActiveConvocation();
    if (!convocation) return;
    if (convocationField.matches("[data-convocation-date]")) convocation.meetingDate = convocationField.value || convocation.matchDate;
    else if (convocationField.matches("[data-convocation-time]")) convocation.meetingTime = convocationField.value;
    else {
      const entries = convocation[convocationField.dataset.format];
      const playerKey = convocationField.dataset.player;
      entries[playerKey] = { ...entries[playerKey], [convocationField.matches("[data-convocation-status]") ? "status" : "reason"]: convocationField.matches("[data-convocation-status]") ? convocationField.value : convocationField.value.trim() };
    }
    saveData("sanfe.convocations", convocations);
    renderers.convocatoria();
    return;
  }
  const input = event.target.closest("#gallery-upload");
  if (!input || !coachMode) return;
  const files = [...input.files].filter((file) => file.type.startsWith("image/"));
  if (!files.length) return;
  try {
    for (const file of files) {
      galleryPhotos.unshift({
        src: await compressPlayerPhoto(file, 1200, 0.76),
        caption: file.name.replace(/\.[^.]+$/, ""),
        date: new Intl.DateTimeFormat("es-ES", { day: "numeric", month: "short", year: "numeric" }).format(new Date()),
      });
    }
    saveData("sanfe.gallery", galleryPhotos);
    renderGaleria();
  } catch {
    window.alert("No se pudieron cargar una o más fotos. Prueba con imágenes más pequeñas.");
  }
});

editorForm.addEventListener("submit", (event) => {
  event.preventDefault();
  if (!coachMode) {
    editorDialog.close();
    return;
  }
  const values = Object.fromEntries(new FormData(editorForm));
  const index = editorForm.dataset.index === "" ? null : Number(editorForm.dataset.index);
  if (editorForm.dataset.type === "fixed-event") {
    const fixedEventId = editorForm.dataset.index;
    const fixedEvent = fixedCalendarEvents[fixedEventId];
    fixedEvent.title = values.title.trim();
    fixedEvent.date = values.date;
    fixedEvent.venue = values.venue.trim();
    if (fixedEvent.type === "Partido") fixedEvent.time = values.time;
    if (fixedEventId === "nextTraining") {
      attendanceSession = fixedEvent.date;
      saveData("sanfe.attendanceSession", attendanceSession);
    }
    saveData("sanfe.fixedCalendarEvents", fixedCalendarEvents);
  } else if (editorForm.dataset.type === "player") {
    const photo = selectedPlayerPhoto !== undefined ? selectedPlayerPhoto : index === null ? "" : players[index].photo || "";
    const player = {
      number: Number(values.number),
      name: values.name.trim(),
      role: values.role.trim(),
      position: values.position,
      initials: values.name.trim().split(/\s+/).map((part) => part[0]).join("").slice(0, 2).toUpperCase(),
      injured: values.availability === "En recuperación",
      gamesPlayed: Math.max(0, Number(values.gamesPlayed) || 0),
      mvp: index === null ? false : Boolean(players[index].mvp),
      photo,
    };
    if (index === null) players.push(player);
    else players[index] = player;
    saveData("sanfe.players", players);
  } else {
    const calendarEvent = { title: values.title.trim(), type: values.type, date: values.date, location: values.location.trim() };
    if (values.type !== "Entrenamiento") calendarEvent.time = values.time;
    if (index === null) calendarEvents.push(calendarEvent);
    else calendarEvents[index] = calendarEvent;
    saveData("sanfe.events", calendarEvents);
  }
  editorDialog.close();
  renderers[activeView]();
});

document.querySelector(".brand").addEventListener("click", (event) => {
  event.preventDefault();
  navigate("clasificacion");
});

modeSwitch.addEventListener("click", () => {
  if (coachMode) {
    coachMode = false;
    modeSwitch.querySelector("span").textContent = "Modo padre / jugador";
    modeSwitch.setAttribute("aria-pressed", "false");
    renderers[activeView]();
    return;
  }
  document.querySelector("#coach-error").hidden = true;
  coachForm.reset();
  coachDialog.showModal();
  document.querySelector("#coach-code").focus();
});

document.querySelector("#coach-cancel").addEventListener("click", () => coachDialog.close());
document.querySelector("#editor-cancel").addEventListener("click", () => editorDialog.close());

coachForm.addEventListener("submit", (event) => {
  event.preventDefault();
  if (document.querySelector("#coach-code").value !== "4321") {
    document.querySelector("#coach-error").hidden = false;
    document.querySelector("#coach-code").select();
    return;
  }
  coachMode = true;
  modeSwitch.querySelector("span").textContent = "Modo entrenador";
  modeSwitch.setAttribute("aria-pressed", "true");
  coachDialog.close();
  connectSharedState().then(() => renderers[activeView()]);
});

normalizeUpcomingTrainings();
applyOfficialMatches(officialMatches);
applyOfficialResults(officialMatches);
const renderClassification = renderers.clasificacion;
renderers.clasificacion = () => {
  renderClassification();
  updateStandingsSummary();
};

normalizeUpcomingTrainings();
navigate("clasificacion");
syncStandings();
if (sharedEndpointUrl) syncSharedState();
window.addEventListener("online", syncStandings);
window.addEventListener("online", syncSharedState);
window.addEventListener("focus", () => {
  if (normalizeUpcomingTrainings()) renderers[activeView]();
  syncStandings();
  syncSharedState();
});
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState !== "visible") return;
  if (normalizeUpcomingTrainings()) renderers[activeView]();
  syncStandings();
  syncSharedState();
});
window.setInterval(syncStandings, 15 * 60 * 1000);
window.setInterval(syncSharedState, 30 * 1000);
window.setInterval(() => {
  if (normalizeUpcomingTrainings()) renderers[activeView]();
}, 60 * 60 * 1000);