
import { useState, useEffect, useRef } from "react";

const CATS_INCOME = ["Salary", "Freelance", "Investment", "Gift", "Other Income"];
const CATS_EXPENSE = ["Food", "Transport", "Housing", "Health", "Shopping", "Entertainment", "Bills", "Other"];
const CB_PALETTE = ["#0072B2","#E69F00","#56B4E9","#009E73","#F0E442","#D55E00","#CC79A7","#999999"];
const GOAL_COLORS = ["#0072B2","#009E73","#E69F00","#CC79A7","#D55E00","#56B4E9"];

function loadSafe(k, def) { try { return JSON.parse(localStorage.getItem(k) || "null") || def; } catch { return def; } }
function saveSafe(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} }
function fmt(n) { return "₹" + Math.abs(n).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
function todayStr() { return new Date().toISOString().slice(0, 10); }
function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2); }

function getFilter(view) {
  const now = new Date();
  if (view === "daily") { const d = todayStr(); return e => e.date === d; }
  if (view === "weekly") {
    const day = now.getDay();
    const s = new Date(now); s.setDate(now.getDate() - day);
    const e2 = new Date(now); e2.setDate(now.getDate() + (6 - day));
    return e => e.date >= s.toISOString().slice(0,10) && e.date <= e2.toISOString().slice(0,10);
  }
  const m = now.toISOString().slice(0, 7);
  return e => e.date.slice(0, 7) === m;
}

const S = {
  wrap: { fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', system-ui, sans-serif", maxWidth: 660, margin: "0 auto", minHeight: "100vh", background: "#f5f5f3" },
  card: { background: "#fff", borderRadius: 14, border: "0.5px solid rgba(0,0,0,0.09)", marginBottom: 0 },
  header: { padding: "1.5rem 1.25rem 1rem", borderBottom: "0.5px solid rgba(0,0,0,0.08)" },
  balLabel: { fontSize: 11, color: "#888780", letterSpacing: "0.07em", textTransform: "uppercase", marginBottom: 3 },
  balAmt: { fontSize: 34, fontWeight: 500, color: "#1a1a18" },
  tabRow: { display: "flex", gap: 4, padding: "0.6rem 1.25rem", borderBottom: "0.5px solid rgba(0,0,0,0.08)" },
  tab: (active) => ({ padding: "5px 14px", borderRadius: 8, border: active ? "0.5px solid rgba(0,0,0,0.18)" : "0.5px solid transparent", fontSize: 13, cursor: "pointer", color: active ? "#1a1a18" : "#5f5e5a", background: active ? "#f0efeb" : "transparent", fontWeight: active ? 500 : 400 }),
  metricGrid: { display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 8, padding: "0.9rem 1.25rem" },
  metric: { background: "#f5f5f3", borderRadius: 8, padding: "0.65rem 0.875rem" },
  metricLabel: { fontSize: 11, color: "#888780", marginBottom: 3, letterSpacing: "0.05em", textTransform: "uppercase" },
  section: { padding: "0 1.25rem 0.875rem" },
  secHeader: { display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 8 },
  secTitle: { fontSize: 11, color: "#888780", letterSpacing: "0.06em", textTransform: "uppercase" },
  addBtn: { display: "flex", alignItems: "center", gap: 4, fontSize: 13, padding: "5px 12px", borderRadius: 8, border: "0.5px solid rgba(0,0,0,0.18)", background: "transparent", color: "#1a1a18", cursor: "pointer" },
  entry: { display: "flex", alignItems: "center", gap: 10, padding: "9px 11px", border: "0.5px solid rgba(0,0,0,0.08)", borderRadius: 8, marginBottom: 5, background: "#fff" },
  iconCircle: (type) => ({ width: 30, height: 30, borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 14, flexShrink: 0, background: type === "income" ? "#E6F1FB" : "#FCEBEB", color: type === "income" ? "#0C447C" : "#791F1F" }),
  entryAmt: (type) => ({ fontSize: 13, fontWeight: 500, color: type === "income" ? "#0C447C" : "#791F1F" }),
  iconBtn: { background: "none", border: "none", cursor: "pointer", color: "#888780", fontSize: 15, padding: "2px 5px", borderRadius: 4 },
  goalCard: { border: "0.5px solid rgba(0,0,0,0.08)", borderRadius: 8, padding: "0.75rem 1rem", marginBottom: 6, background: "#fff" },
  goalTrack: { height: 8, background: "#f0efeb", borderRadius: 4, overflow: "hidden", marginBottom: 4 },
  overlay: { position: "fixed", inset: 0, background: "rgba(0,0,0,0.35)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 200 },
  modal: { background: "#fff", borderRadius: 14, border: "0.5px solid rgba(0,0,0,0.18)", padding: "1.25rem", width: 340, maxWidth: "95vw" },
  field: { marginBottom: 10 },
  fieldLabel: { display: "block", fontSize: 12, color: "#5f5e5a", marginBottom: 3 },
  input: { width: "100%", fontSize: 13, padding: "7px 10px", borderRadius: 8, border: "0.5px solid rgba(0,0,0,0.18)", background: "#f5f5f3", color: "#1a1a18", fontFamily: "inherit", outline: "none", boxSizing: "border-box" },
  typeBtn: (active, type) => ({ padding: "8px", borderRadius: 8, border: active ? (type === "income" ? "0.5px solid #85B7EB" : "0.5px solid #F09595") : "0.5px solid rgba(0,0,0,0.18)", background: active ? (type === "income" ? "#E6F1FB" : "#FCEBEB") : "transparent", cursor: "pointer", fontSize: 13, color: active ? (type === "income" ? "#0C447C" : "#791F1F") : "#5f5e5a", fontWeight: active ? 500 : 400, fontFamily: "inherit" }),
  btnCancel: { padding: "7px 16px", borderRadius: 8, border: "0.5px solid rgba(0,0,0,0.18)", background: "transparent", cursor: "pointer", fontSize: 13, color: "#5f5e5a", fontFamily: "inherit" },
  btnSave: { padding: "7px 16px", borderRadius: 8, border: "0.5px solid rgba(0,0,0,0.18)", background: "#f0efeb", cursor: "pointer", fontSize: 13, fontWeight: 500, color: "#1a1a18", fontFamily: "inherit" },
  legend: { display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 6 },
  legendItem: { display: "flex", alignItems: "center", gap: 5, fontSize: 11, color: "#5f5e5a" },
  swatch: (color) => ({ width: 10, height: 10, borderRadius: 2, background: color, flexShrink: 0 }),
  empty: { textAlign: "center", padding: "1.5rem", color: "#888780", fontSize: 13 },
};

function BarChart({ catTotals }) {
  const canvasRef = useRef(null);
  const chartRef = useRef(null);
  const cats = Object.keys(catTotals);
  const vals = cats.map(c => catTotals[c]);

  useEffect(() => {
    if (!cats.length) { if (chartRef.current) { chartRef.current.destroy(); chartRef.current = null; } return; }
    const Script = document.createElement("script");
    Script.src = "https://cdnjs.cloudflare.com/ajax/libs/Chart.js/4.4.1/chart.umd.js";
    Script.onload = () => {
      if (chartRef.current) chartRef.current.destroy();
      chartRef.current = new window.Chart(canvasRef.current, {
        type: "bar",
        data: { labels: cats, datasets: [{ data: vals, backgroundColor: cats.map((_, i) => CB_PALETTE[i % CB_PALETTE.length]), borderRadius: 3, borderSkipped: false }] },
        options: {
          responsive: true, maintainAspectRatio: false,
          plugins: { legend: { display: false }, tooltip: { callbacks: { label: c => " " + fmt(c.raw) } } },
          scales: {
            x: { grid: { display: false }, ticks: { font: { size: 11 }, color: "#888780", autoSkip: false, maxRotation: 30 } },
            y: { grid: { color: "rgba(130,130,120,0.12)" }, ticks: { font: { size: 11 }, color: "#888780", callback: v => "₹" + v } }
          }
        }
      });
    };
    if (!window.Chart) document.head.appendChild(Script);
    else Script.onload();
    return () => { if (chartRef.current) { chartRef.current.destroy(); chartRef.current = null; } };
  }, [JSON.stringify(catTotals)]);

  if (!cats.length) return <div style={S.empty}>No expenses this period</div>;
  return (
    <>
      <div style={S.legend}>
        {cats.map((c, i) => (
          <span key={c} style={S.legendItem}>
            <span style={S.swatch(CB_PALETTE[i % CB_PALETTE.length])} />
            {c} {fmt(catTotals[c])}
          </span>
        ))}
      </div>
      <div style={{ position: "relative", width: "100%", height: 160 }}>
        <canvas ref={canvasRef} role="img" aria-label="Bar chart of spending by category." />
      </div>
    </>
  );
}

function EntryModal({ entry, onSave, onClose }) {
  const [type, setType] = useState(entry?.type || "expense");
  const [date, setDate] = useState(entry?.date || todayStr());
  const [amount, setAmount] = useState(entry?.amount || "");
  const [category, setCategory] = useState(entry?.category || (entry?.type === "income" ? CATS_INCOME[0] : CATS_EXPENSE[0]));
  const [note, setNote] = useState(entry?.note || "");

  const cats = type === "income" ? CATS_INCOME : CATS_EXPENSE;

  function switchType(t) {
    setType(t);
    setCategory(t === "income" ? CATS_INCOME[0] : CATS_EXPENSE[0]);
  }

  function handleSave() {
    const amt = parseFloat(amount);
    if (!date || isNaN(amt) || amt <= 0) return;
    onSave({ id: entry?.id || uid(), date, amount: amt, category, note: note.trim(), type });
  }

  return (
    <div style={S.overlay} onClick={e => e.target === e.currentTarget && onClose()}>
      <div style={S.modal}>
        <div style={{ fontSize: 14, fontWeight: 500, marginBottom: "0.875rem", color: "#1a1a18" }}>{entry ? "Edit entry" : "New entry"}</div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6, marginBottom: 10 }}>
          <button style={S.typeBtn(type === "income", "income")} onClick={() => switchType("income")}>↙ Income</button>
          <button style={S.typeBtn(type === "expense", "expense")} onClick={() => switchType("expense")}>↗ Expense</button>
        </div>
        {[
          ["Date", <input key="d" type="date" style={S.input} value={date} onChange={e => setDate(e.target.value)} />],
          ["Amount (₹)", <input key="a" type="number" style={S.input} min="0" step="0.01" placeholder="0.00" value={amount} onChange={e => setAmount(e.target.value)} />],
          ["Category", <select key="c" style={S.input} value={category} onChange={e => setCategory(e.target.value)}>{cats.map(c => <option key={c}>{c}</option>)}</select>],
          ["Note", <textarea key="n" style={{ ...S.input, height: 52, resize: "none" }} placeholder="Optional…" value={note} onChange={e => setNote(e.target.value)} />],
        ].map(([label, el]) => (
          <div key={label} style={S.field}><label style={S.fieldLabel}>{label}</label>{el}</div>
        ))}
        <div style={{ display: "flex", gap: 6, justifyContent: "flex-end", marginTop: "0.875rem" }}>
          <button style={S.btnCancel} onClick={onClose}>Cancel</button>
          <button style={S.btnSave} onClick={handleSave}>Save</button>
        </div>
      </div>
    </div>
  );
}

function GoalModal({ goal, onSave, onClose }) {
  const [name, setName] = useState(goal?.name || "");
  const [target, setTarget] = useState(goal?.target || "");
  const [deadline, setDeadline] = useState(goal?.deadline || "");

  function handleSave() {
    const t = parseFloat(target);
    if (!name.trim() || isNaN(t) || t <= 0) return;
    onSave({ id: goal?.id || uid(), name: name.trim(), target: t, deadline });
  }

  return (
    <div style={S.overlay} onClick={e => e.target === e.currentTarget && onClose()}>
      <div style={S.modal}>
        <div style={{ fontSize: 14, fontWeight: 500, marginBottom: "0.875rem", color: "#1a1a18" }}>{goal ? "Edit goal" : "New savings goal"}</div>
        {[
          ["Goal name", <input key="n" type="text" style={S.input} placeholder="e.g. Emergency fund" value={name} onChange={e => setName(e.target.value)} />],
          ["Target amount (₹)", <input key="t" type="number" style={S.input} min="1" step="1" placeholder="50000" value={target} onChange={e => setTarget(e.target.value)} />],
          ["Target date (optional)", <input key="d" type="date" style={S.input} value={deadline} onChange={e => setDeadline(e.target.value)} />],
        ].map(([label, el]) => (
          <div key={label} style={S.field}><label style={S.fieldLabel}>{label}</label>{el}</div>
        ))}
        <div style={{ display: "flex", gap: 6, justifyContent: "flex-end", marginTop: "0.875rem" }}>
          <button style={S.btnCancel} onClick={onClose}>Cancel</button>
          <button style={S.btnSave} onClick={handleSave}>Save</button>
        </div>
      </div>
    </div>
  );
}

export default function FinanceTracker() {
  const [entries, setEntries] = useState(() => loadSafe("pft_entries", []));
  const [goals, setGoals] = useState(() => loadSafe("pft_goals", []));
  const [view, setView] = useState("daily");
  const [entryModal, setEntryModal] = useState(null);
  const [goalModal, setGoalModal] = useState(null);

  useEffect(() => saveSafe("pft_entries", entries), [entries]);
  useEffect(() => saveSafe("pft_goals", goals), [goals]);

  const filt = getFilter(view);
  const visible = entries.filter(filt);
  let totalIn = 0, totalOut = 0;
  const catTotals = {};
  visible.forEach(e => {
    if (e.type === "income") totalIn += e.amount;
    else { totalOut += e.amount; catTotals[e.category] = (catTotals[e.category] || 0) + e.amount; }
  });
  const net = totalIn - totalOut;
  const allNet = entries.reduce((s, e) => e.type === "income" ? s + e.amount : s - e.amount, 0);
  const saved = Math.max(0, allNet);

  function saveEntry(e) {
    setEntries(prev => prev.find(x => x.id === e.id) ? prev.map(x => x.id === e.id ? e : x) : [...prev, e]);
    setEntryModal(null);
  }
  function saveGoal(g) {
    setGoals(prev => prev.find(x => x.id === g.id) ? prev.map(x => x.id === g.id ? g : x) : [...prev, g]);
    setGoalModal(null);
  }

  const viewLabels = { daily: "today's entries", weekly: "this week's entries", monthly: "this month's entries" };
  const sorted = [...visible].sort((a, b) => b.date.localeCompare(a.date));

  return (
    <div style={S.wrap}>
      <div style={{ ...S.card, margin: "1rem" }}>

        {/* Header */}
        <div style={S.header}>
          <div style={S.balLabel}>running balance</div>
          <div style={{ ...S.balAmt, color: allNet < 0 ? "#A32D2D" : "#1a1a18" }}>
            {allNet < 0 ? "-" : ""}{fmt(allNet)}
          </div>
        </div>

        {/* Tabs */}
        <div style={S.tabRow}>
          {["daily","weekly","monthly"].map(v => (
            <button key={v} style={S.tab(view === v)} onClick={() => setView(v)}>{v.charAt(0).toUpperCase()+v.slice(1)}</button>
          ))}
        </div>

        {/* Summary */}
        <div style={S.metricGrid}>
          {[["money in", fmt(totalIn), "#0C447C"], ["money out", fmt(totalOut), "#791F1F"], ["net", (net < 0 ? "-" : "+") + fmt(net), net >= 0 ? "#085041" : "#A32D2D"]].map(([label, val, color]) => (
            <div key={label} style={S.metric}>
              <div style={S.metricLabel}>{label}</div>
              <div style={{ fontSize: 16, fontWeight: 500, color }}>{val}</div>
            </div>
          ))}
        </div>

        {/* Chart */}
        <div style={S.section}>
          <div style={S.secHeader}><div style={S.secTitle}>spending by category</div></div>
          <BarChart catTotals={catTotals} />
        </div>

        {/* Goals */}
        <div style={{ ...S.section, borderTop: "0.5px solid rgba(0,0,0,0.06)", paddingTop: "0.875rem" }}>
          <div style={S.secHeader}>
            <div style={S.secTitle}>savings goals</div>
            <button style={S.addBtn} onClick={() => setGoalModal({})}>+ New goal</button>
          </div>
          {goals.length === 0 ? (
            <div style={S.empty}>No goals yet — add one above</div>
          ) : goals.map((g, i) => {
            const pct = Math.min(100, Math.round((saved / g.target) * 100));
            const color = GOAL_COLORS[i % GOAL_COLORS.length];
            return (
              <div key={g.id} style={S.goalCard}>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 6 }}>
                  <div>
                    <div style={{ fontSize: 13, fontWeight: 500, color: "#1a1a18" }}>⊙ {g.name}</div>
                    <div style={{ fontSize: 12, color: "#5f5e5a", marginTop: 2 }}>{fmt(Math.min(saved, g.target))} of {fmt(g.target)}</div>
                  </div>
                  <div style={{ display: "flex", gap: 3 }}>
                    <button style={S.iconBtn} onClick={() => setGoalModal(g)} aria-label="Edit goal">✎</button>
                    <button style={S.iconBtn} onClick={() => setGoals(prev => prev.filter(x => x.id !== g.id))} aria-label="Delete goal">✕</button>
                  </div>
                </div>
                <div style={S.goalTrack}><div style={{ height: "100%", borderRadius: 4, background: color, width: `${pct}%`, transition: "width .4s" }} /></div>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11, color: "#888780" }}>
                  <span style={{ fontWeight: 500, color: "#1a1a18" }}>{pct}%</span>
                  <span>{g.deadline ? "by " + g.deadline : ""}</span>
                </div>
              </div>
            );
          })}
        </div>

        {/* Entries */}
        <div style={{ ...S.section, borderTop: "0.5px solid rgba(0,0,0,0.06)", paddingTop: "0.875rem" }}>
          <div style={S.secHeader}>
            <div style={S.secTitle}>{viewLabels[view]}</div>
            <button style={S.addBtn} onClick={() => setEntryModal({})}>+ Add entry</button>
          </div>
          {sorted.length === 0 ? (
            <div style={S.empty}>No entries for this period</div>
          ) : sorted.map(e => (
            <div key={e.id} style={S.entry}>
              <div style={S.iconCircle(e.type)}>{e.type === "income" ? "↙" : "↗"}</div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 5 }}>
                  <span style={{ fontSize: 12, fontWeight: 500, color: "#1a1a18" }}>{e.category}</span>
                  <span style={{ fontSize: 10, padding: "1px 5px", borderRadius: 8, background: "#f0efeb", color: "#5f5e5a" }}>{e.type}</span>
                </div>
                {e.note && <div style={{ fontSize: 11, color: "#5f5e5a", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", marginTop: 1 }}>{e.note}</div>}
                <div style={{ fontSize: 11, color: "#888780" }}>{e.date}</div>
              </div>
              <div style={{ textAlign: "right", flexShrink: 0 }}>
                <div style={S.entryAmt(e.type)}>{e.type === "income" ? "+" : "-"}{fmt(e.amount)}</div>
                <div style={{ display: "flex", gap: 3, marginTop: 2, justifyContent: "flex-end" }}>
                  <button style={S.iconBtn} onClick={() => setEntryModal(e)} aria-label="Edit">✎</button>
                  <button style={S.iconBtn} onClick={() => setEntries(prev => prev.filter(x => x.id !== e.id))} aria-label="Delete">✕</button>
                </div>
              </div>
            </div>
          ))}
        </div>

      </div>

      {entryModal !== null && (
        <EntryModal entry={entryModal.id ? entryModal : null} onSave={saveEntry} onClose={() => setEntryModal(null)} />
      )}
      {goalModal !== null && (
        <GoalModal goal={goalModal.id ? goalModal : null} onSave={saveGoal} onClose={() => setGoalModal(null)} />
      )}
    </div>
  );
}