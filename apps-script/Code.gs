const SPREADSHEET_ID = "17zKX5UQtnNfV9UsbxblF8dekFOkySxBz7SIU6rTXMxk";
const ATTENDANCE_SHEET_NAME = "Asistencias";
const SHARED_STATE_SHEET_NAME = "Datos compartidos";
const ATTENDANCE_HEADERS = ["Fecha", "Dorsal", "Jugador", "Estado"];
const VALID_STATUSES = ["Asiste", "Falta", "Justificado"];
const MAX_STATE_LENGTH = 5000000;
const STATE_CHUNK_LENGTH = 40000;

function doPost(event) {
  let payload;
  try {
    payload = JSON.parse(event.parameter.payload);
    if (!payload || typeof payload.nonce !== "string" || !payload.nonce) {
      throw new Error("Falta el identificador de la solicitud");
    }

    const lock = LockService.getScriptLock();
    lock.waitLock(10000);
    try {
      if (payload.action === "load-state") {
        return response_(payload, true, loadSharedState_());
      }
      if (payload.action === "save-state") {
        saveSharedState_(payload.state);
        return response_(payload, true);
      }
      validatePayload_(payload);
      saveAttendance_(payload);
    } finally {
      lock.releaseLock();
    }

    return response_(payload, true);
  } catch (error) {
    console.error(error);
    return response_(payload || {}, false);
  }
}

function loadSharedState_() {
  const sheet = SpreadsheetApp.openById(SPREADSHEET_ID).getSheetByName(SHARED_STATE_SHEET_NAME);
  if (!sheet || sheet.getLastRow() < 2) return null;
  const rows = sheet.getRange(2, 1, sheet.getLastRow() - 1, 2).getDisplayValues();
  const content = rows.map((row) => row[1]).join("");
  return content ? JSON.parse(content) : null;
}

function saveSharedState_(state) {
  if (!state || typeof state !== "object" || Array.isArray(state)) {
    throw new Error("Los datos compartidos no tienen un formato válido");
  }
  if (!Array.isArray(state.players) || !Array.isArray(state.calendarEvents) || !Array.isArray(state.galleryPhotos)) {
    throw new Error("Faltan datos de plantilla, calendario o galería");
  }
  const content = JSON.stringify(state);
  if (content.length > MAX_STATE_LENGTH) {
    throw new Error("Los datos compartidos superan el límite permitido");
  }

  const spreadsheet = SpreadsheetApp.openById(SPREADSHEET_ID);
  let sheet = spreadsheet.getSheetByName(SHARED_STATE_SHEET_NAME);
  if (!sheet) sheet = spreadsheet.insertSheet(SHARED_STATE_SHEET_NAME);
  const chunkCount = Math.ceil(content.length / STATE_CHUNK_LENGTH);
  const rows = [["Parte", "Contenido"]];
  for (let offset = 0; offset < content.length; offset += STATE_CHUNK_LENGTH) {
    rows.push([rows.length - 1, content.slice(offset, offset + STATE_CHUNK_LENGTH)]);
  }
  const previousRows = sheet.getLastRow();
  if (previousRows) sheet.getRange(1, 1, previousRows, 2).clearContent();
  if (sheet.getMaxRows() < rows.length) {
    sheet.insertRowsAfter(sheet.getMaxRows(), rows.length - sheet.getMaxRows());
  }
  sheet.getRange(1, 1, rows.length, 2).setValues(rows);
  sheet.getRange(1, 1).setNote(`Shared app state: ${chunkCount} chunks`);
}

function validatePayload_(payload) {
  if (!payload || !/^\d{4}-\d{2}-\d{2}$/.test(payload.sessionDate)) {
    throw new Error("Fecha de sesión no válida");
  }
  if (!Array.isArray(payload.entries) || payload.entries.length === 0) {
    throw new Error("No hay jugadores que guardar");
  }
  if (typeof payload.nonce !== "string" || !payload.nonce) {
    throw new Error("Falta el identificador de confirmación");
  }
  payload.entries.forEach((entry) => {
    if (!Number.isInteger(entry.number) || !entry.name || !VALID_STATUSES.includes(entry.status)) {
      throw new Error("Hay una asistencia incompleta o no válida");
    }
  });
}

function saveAttendance_(payload) {
  const spreadsheet = SpreadsheetApp.openById(SPREADSHEET_ID);
  let sheet = spreadsheet.getSheetByName(ATTENDANCE_SHEET_NAME);
  if (!sheet) sheet = spreadsheet.insertSheet(ATTENDANCE_SHEET_NAME);

  if (sheet.getLastRow() === 0) {
    sheet.getRange(1, 1, 1, ATTENDANCE_HEADERS.length).setValues([ATTENDANCE_HEADERS]);
  } else {
    const headers = sheet.getRange(1, 1, 1, ATTENDANCE_HEADERS.length).getDisplayValues()[0];
    if (ATTENDANCE_HEADERS.some((header, index) => headers[index] !== header)) {
      throw new Error(`La pestaña ${ATTENDANCE_SHEET_NAME} debe tener las columnas Fecha, Dorsal, Jugador y Estado`);
    }
  }

  const existingRows = sheet.getLastRow() > 1
    ? sheet.getRange(2, 1, sheet.getLastRow() - 1, ATTENDANCE_HEADERS.length).getValues()
    : [];
  const rowByKey = new Map();
  existingRows.forEach((row, index) => {
    rowByKey.set(`${normalizeDate_(row[0])}:${row[1]}`, index + 2);
  });

  const newRows = [];
  payload.entries.forEach((entry) => {
    const values = [payload.sessionDate, entry.number, entry.name, entry.status];
    const existingRow = rowByKey.get(`${payload.sessionDate}:${entry.number}`);
    if (existingRow) sheet.getRange(existingRow, 1, 1, values.length).setValues([values]);
    else newRows.push(values);
  });

  if (newRows.length) {
    sheet.getRange(sheet.getLastRow() + 1, 1, newRows.length, ATTENDANCE_HEADERS.length).setValues(newRows);
  }
}

function normalizeDate_(value) {
  if (value instanceof Date) {
    return Utilities.formatDate(value, Session.getScriptTimeZone(), "yyyy-MM-dd");
  }
  return String(value).trim();
}

function response_(payload, ok, state) {
  const isAttendance = !payload.action || payload.action === "attendance";
  const result = { type: isAttendance ? "sanfe-attendance-result" : "sanfe-shared-result", nonce: payload.nonce || "", ok };
  if (state !== undefined) result.state = state;
  const message = JSON.stringify(result)
    .replace(/</g, "\\u003c");
  return HtmlService.createHtmlOutput(`<script>parent.postMessage(${message}, "*");</script>`)
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}