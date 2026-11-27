/**
 * Izin Keluar Area Toko MOI
 * Buat spreadsheet baru, buka Extensions > Apps Script, lalu tempel file ini.
 * Ubah SECRET_KEY dengan string acak panjang yang sama dengan GOOGLE_SCRIPT_SECRET di Vercel.
 */
const SHEET_NAME = "Data Izin";
const SECRET_KEY = "GANTI_DENGAN_SECRET_ACAK_PANJANG";

function doGet() {
  return json_({ ok: true, service: "Izin Keluar Area Toko MOI", message: "API aktif." });
}

function doPost(e) {
  try {
    const body = JSON.parse((e && e.postData && e.postData.contents) || "{}");
    if (!body.secret || body.secret !== SECRET_KEY) return json_({ ok: false, error: "Unauthorized." });
    const sheet = getSheet_();
    const action = body.action;

    if (action === "list") {
      const values = sheet.getDataRange().getValues();
      const rows = values.slice(1).filter(r => r[0]).map(r => ({
        id: String(r[0]), name: String(r[1]), time: String(r[2]), purpose: String(r[3]),
        status: String(r[4]), createdAt: String(r[5] || ""), completedAt: String(r[6] || "")
      })).reverse();
      return json_({ ok: true, rows: rows });
    }

    if (action === "create") {
      const r = body.row || {};
      if (!r.id || !r.name || !r.time || !r.purpose || !["Izin", "Selesai"].includes(r.status)) {
        return json_({ ok: false, error: "Data tidak lengkap." });
      }
      const now = new Date();
      const completedAt = r.status === "Selesai" ? now.toISOString() : "";
      sheet.appendRow([r.id, r.name, r.time, r.purpose, r.status, now.toISOString(), completedAt]);
      return json_({ ok: true, row: Object.assign({}, r, { createdAt: now.toISOString(), completedAt: completedAt }) });
    }

    if (action === "update") {
      const id = String(body.id || "");
      if (!id || body.status !== "Selesai") return json_({ ok: false, error: "Data update tidak valid." });
      const values = sheet.getDataRange().getValues();
      for (let i = 1; i < values.length; i++) {
        if (String(values[i][0]) === id) {
          if (String(values[i][4]) === "Selesai") {
            return json_({ ok: true, row: rowFrom_(values[i]) });
          }
          const completedAt = new Date().toISOString();
          sheet.getRange(i + 1, 5).setValue("Selesai");
          sheet.getRange(i + 1, 7).setValue(completedAt);
          const updated = values[i].slice();
          updated[4] = "Selesai"; updated[6] = completedAt;
          return json_({ ok: true, row: rowFrom_(updated) });
        }
      }
      return json_({ ok: false, error: "ID perizinan tidak ditemukan." });
    }

    return json_({ ok: false, error: "Action tidak dikenal." });
  } catch (err) {
    return json_({ ok: false, error: String(err) });
  }
}

function getSheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(SHEET_NAME);
    sheet.appendRow(["ID", "Nama", "Waktu Izin", "Keperluan", "Status", "Waktu Input", "Waktu Selesai"]);
    sheet.setFrozenRows(1);
    sheet.getRange(1, 1, 1, 7).setFontWeight("bold").setBackground("#8062bd").setFontColor("#ffffff");
    sheet.autoResizeColumns(1, 7);
  }
  return sheet;
}

function rowFrom_(r) {
  return { id: String(r[0]), name: String(r[1]), time: String(r[2]), purpose: String(r[3]),
    status: String(r[4]), createdAt: String(r[5] || ""), completedAt: String(r[6] || "") };
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}