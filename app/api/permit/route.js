import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function config() {
  const { GOOGLE_SCRIPT_URL, GOOGLE_SCRIPT_SECRET, FONNTE_TOKEN, FONNTE_GROUP_ID } = process.env;
  if (!GOOGLE_SCRIPT_URL || !GOOGLE_SCRIPT_SECRET) throw new Error("Konfigurasi Google Apps Script belum lengkap.");
  return { scriptUrl: GOOGLE_SCRIPT_URL, secret: GOOGLE_SCRIPT_SECRET, fonnteToken: FONNTE_TOKEN, groupId: FONNTE_GROUP_ID };
}

async function sheets(action, payload = {}) {
  const c = config();
  const response = await fetch(c.scriptUrl, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ secret: c.secret, action, ...payload }),
    cache: "no-store",
    redirect: "follow"
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok || data.ok === false) throw new Error(data.error || "Google Spreadsheet gagal memproses permintaan.");
  return data;
}

async function notify(message) {
  const c = config();
  if (!c.fonnteToken || !c.groupId) return { sent: false, reason: "Fonnte belum dikonfigurasi." };
  const body = new URLSearchParams({ target: c.groupId, message, countryCode: "0", typing: "false" });
  const response = await fetch("https://api.fonnte.com/send", {
    method: "POST",
    headers: { Authorization: c.fonnteToken, "Content-Type": "application/x-www-form-urlencoded" },
    body,
    cache: "no-store"
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok || data.status === false || data.Status === false) {
    throw new Error(data.reason || data.detail || "Gateway WhatsApp gagal mengirim pesan.");
  }
  return { sent: true };
}

function safeText(value, max) {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

export async function GET() {
  try {
    const data = await sheets("list");
    return NextResponse.json({ rows: data.rows || [] });
  } catch (e) { return NextResponse.json({ error: e.message }, { status: 500 }); }
}

export async function POST(request) {
  try {
    const body = await request.json();
    const name = safeText(body.name, 100);
    const purpose = safeText(body.purpose, 500);
    const time = safeText(body.time, 40);
    const status = body.status;
    if (!name || !purpose || !time || !["Izin", "Selesai"].includes(status)) {
      return NextResponse.json({ error: "Lengkapi nama, waktu, keperluan, dan status." }, { status: 400 });
    }
    const id = crypto.randomUUID();
    const result = await sheets("create", { row: { id, name, time, purpose, status } });
    const msg = `📋 *IZIN KELUAR AREA TOKO MOI*\n\nStatus: *${status.toUpperCase()}*\nNama: ${name}\nWaktu: ${time.replace("T", " ")}\nKeperluan: ${purpose}\n\n© Youdth Project`;
    let wa;
    try { wa = await notify(msg); }
    catch (e) { wa = { sent: false, error: e.message }; }
    return NextResponse.json({ ok: true, message: wa.sent ? "Data tersimpan dan notifikasi WhatsApp terkirim." : `Data tersimpan, tetapi WhatsApp belum terkirim: ${wa.error || wa.reason}`, whatsapp: wa, row: result.row });
  } catch (e) { return NextResponse.json({ error: e.message }, { status: 500 }); }
}

export async function PATCH(request) {
  try {
    const body = await request.json();
    const id = safeText(body.id, 100);
    if (!id || body.status !== "Selesai") return NextResponse.json({ error: "Permintaan perubahan status tidak valid." }, { status: 400 });
    const result = await sheets("update", { id, status: "Selesai" });
    const row = result.row || {};
    const msg = `✅ *IZIN SELESAI – AREA TOKO MOI*\n\nNama: ${row.name || "Karyawan"}\nWaktu izin: ${String(row.time || "").replace("T", " ")}\nWaktu selesai: ${row.completedAt || new Date().toISOString()}\nKeperluan: ${row.purpose || "-"}\n\nStatus: *SELESAI*\n© Youdth Project`;
    let wa;
    try { wa = await notify(msg); }
    catch (e) { wa = { sent: false, error: e.message }; }
    return NextResponse.json({ ok: true, message: wa.sent ? "Status diperbarui dan notifikasi terkirim." : `Status diperbarui, tetapi WhatsApp belum terkirim: ${wa.error || wa.reason}`, whatsapp: wa });
  } catch (e) { return NextResponse.json({ error: e.message }, { status: 500 }); }
}