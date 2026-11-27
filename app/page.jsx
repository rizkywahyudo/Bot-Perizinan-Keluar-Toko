 "use client";

import { useCallback, useEffect, useMemo, useState } from "react";

const emptyForm = { name: "", time: "", purpose: "", status: "Izin" };
const dateTimeLocal = () => {
  const d = new Date();
  const local = new Date(d.getTime() - d.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 16);
};
const fmt = (value) => {
  if (!value) return "-";
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? value : new Intl.DateTimeFormat("id-ID", {
    dateStyle: "medium", timeStyle: "short"
  }).format(d);
};

export default function Home() {
  const [form, setForm] = useState(emptyForm);
  const [rows, setRows] = useState([]);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState({ type: "", text: "" });
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("Semua");

  const loadRows = useCallback(async () => {
    try {
      const res = await fetch("/api/permit", { cache: "no-store" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Gagal mengambil data.");
      setRows(data.rows || []);
    } catch (e) {
      setNotice({ type: "error", text: e.message });
    } finally { setLoading(false); }
  }, []);

  useEffect(() => { loadRows(); }, [loadRows]);

  const stats = useMemo(() => ({
    total: rows.length,
    izin: rows.filter(x => x.status === "Izin").length,
    selesai: rows.filter(x => x.status === "Selesai").length
  }), [rows]);

  const visibleRows = useMemo(() => rows.filter(row => {
    const matchText = `${row.name} ${row.purpose}`.toLowerCase().includes(query.toLowerCase());
    const matchStatus = filter === "Semua" || row.status === filter;
    return matchText && matchStatus;
  }), [rows, query, filter]);

  function updateField(e) {
    setForm(old => ({ ...old, [e.target.name]: e.target.value }));
  }

  async function submit(e) {
    e.preventDefault();
    setBusy(true); setNotice({ type: "", text: "" });
    try {
      const res = await fetch("/api/permit", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form)
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Gagal menyimpan izin.");
      setNotice({ type: "success", text: data.message || "Data izin berhasil disimpan." });
      setForm({ ...emptyForm, time: dateTimeLocal() });
      await loadRows();
    } catch (e) {
      setNotice({ type: "error", text: e.message });
    } finally { setBusy(false); }
  }

  async function finish(row) {
    if (row.status === "Selesai") return;
    if (!window.confirm(`Ubah status izin ${row.name} menjadi Selesai?`)) return;
    setBusy(true); setNotice({ type: "", text: "" });
    try {
      const res = await fetch("/api/permit", {
        method: "PATCH", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: row.id, status: "Selesai" })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Gagal memperbarui status.");
      setNotice({ type: "success", text: data.message || "Status berhasil diperbarui." });
      await loadRows();
    } catch (e) {
      setNotice({ type: "error", text: e.message });
    } finally { setBusy(false); }
  }

  return (
    <main className="shell">
      <header className="topbar">
        <div className="brand">
          <div className="brand-icon">MOI</div>
          <div><span className="eyebrow">AREA TOKO</span><h1>Izin Keluar</h1><p>Monitoring perizinan karyawan</p></div>
        </div>
        <div className="live"><span /> Sistem pencatatan</div>
      </header>

      <section className="hero">
        <div><span className="eyebrow light">IZIN KELUAR AREA TOKO MOI</span>
          <h2>Catat izin.<br/>Pantau dengan mudah.</h2>
          <p>Form perizinan keluar dan pencatatan waktu kembali dalam satu tempat.</p>
        </div>
        <div className="hero-mark">✦</div>
      </section>

      {notice.text && <div className={`notice ${notice.type}`} role="status">{notice.text}</div>}

      <section className="stats">
        <article className="stat"><span>Total Catatan</span><strong>{stats.total}</strong><small>Seluruh riwayat</small></article>
        <article className="stat"><span>Sedang Izin</span><strong>{stats.izin}</strong><small>Belum selesai</small></article>
        <article className="stat"><span>Selesai</span><strong>{stats.selesai}</strong><small>Sudah kembali</small></article>
      </section>

      <section className="panel form-panel">
        <div className="section-heading"><div><span className="eyebrow">FORMULIR</span><h3>Buat Perizinan</h3></div><span className="step">01 / INPUT</span></div>
        <form onSubmit={submit}>
          <div className="field"><label htmlFor="name">Nama karyawan</label>
            <input id="name" name="name" value={form.name} onChange={updateField} placeholder="Masukkan nama lengkap" maxLength={100} required /></div>
          <div className="field"><label htmlFor="time">Waktu izin</label>
            <input id="time" name="time" type="datetime-local" value={form.time} onChange={updateField} required /></div>
          <div className="field"><label htmlFor="purpose">Keperluan izin</label>
            <textarea id="purpose" name="purpose" value={form.purpose} onChange={updateField} placeholder="Contoh: membeli kebutuhan operasional" rows={3} maxLength={500} required /></div>
          <div className="field"><label>Status</label>
            <div className="status-choice">
              {["Izin", "Selesai"].map(s => <button type="button" key={s} onClick={() => setForm(old => ({...old, status:s}))} className={`choice ${form.status === s ? "selected" : ""}`}>{s === "Izin" ? "◷" : "✓"} <span>{s}</span></button>)}
            </div>
          </div>
          <button className="primary" type="submit" disabled={busy}>{busy ? "Memproses..." : "Kirim Perizinan"} <span>→</span></button>
          <p className="form-note">Data akan dicatat ke Google Spreadsheet dan notifikasi dikirim ke grup WhatsApp.</p>
        </form>
      </section>

      <section className="panel history-panel">
        <div className="section-heading"><div><span className="eyebrow">DATABASE</span><h3>Riwayat Perizinan</h3></div>
          <button className="refresh" onClick={loadRows} aria-label="Muat ulang">↻</button></div>
        <div className="tools">
          <input aria-label="Cari nama atau keperluan" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Cari nama atau keperluan..." />
          <select value={filter} onChange={e=>setFilter(e.target.value)} aria-label="Filter status">
            <option>Semua</option><option>Izin</option><option>Selesai</option>
          </select>
        </div>
        {loading ? <div className="empty">Memuat data...</div> : visibleRows.length === 0 ? <div className="empty">Belum ada data perizinan.</div> :
          <div className="table-wrap"><table><thead><tr><th>Nama & Keperluan</th><th>Waktu Izin</th><th>Status</th><th>Aksi</th></tr></thead>
            <tbody>{visibleRows.map(row=><tr key={row.id}>
              <td><strong>{row.name}</strong><small>{row.purpose}</small></td>
              <td>{fmt(row.time)}</td>
              <td><span className={`pill ${row.status === "Izin" ? "pending" : "done"}`}>{row.status}</span></td>
              <td>{row.status === "Izin" ? <button className="finish" disabled={busy} onClick={()=>finish(row)}>Selesaikan</button> : <small>{row.completedAt ? `Kembali: ${fmt(row.completedAt)}` : "—"}</small>}</td>
            </tr>)}</tbody></table></div>}
      </section>

      <footer>© Youdth Project · Izin Keluar Area Toko MOI <span>Lavender Edition</span></footer>
    </main>
  );
}