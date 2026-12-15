import { useState, useEffect, useMemo, useCallback, useRef } from "react";
import { getBookingsForDateRange, getSessionsForDateRange } from "./api/firestore";
import { api } from "./api/client";

const CACHE_FRESH_MS = 60_000;
const DB_RANGE_TIMEOUT_MS = 30_000;
const SNAPSHOT_MAX_AGE_MS = 3 * 24 * 60 * 60 * 1000;

// Month results kept for the whole browser session (survives leaving the page).
const MONTH_CACHE = new Map();

// Last-seen numbers per month, kept in localStorage so the calendar can paint
// instantly on the next visit while fresh data loads in the background.
// Only the small per-day summary is stored, never the raw booking rows.
const snapKey = (monthKey) => `acal:v1:${monthKey}`;
function readSnapshot(monthKey) {
  try {
    const raw = JSON.parse(localStorage.getItem(snapKey(monthKey)) || "null");
    if (!raw || Date.now() - raw.ts > SNAPSHOT_MAX_AGE_MS) return null;
    return new Map(raw.days.map(([date, d]) => [date, {
      colleges: new Set(d.c), bookings: d.b, sessions: d.s, published: d.p, toPublish: d.t,
    }]));
  } catch { return null; }
}
function writeSnapshot(monthKey, statsMap, monthPrefix) {
  try {
    const days = [];
    statsMap.forEach((v, date) => {
      if (date.startsWith(monthPrefix)) days.push([date, { c: [...v.colleges], b: v.bookings, s: v.sessions, p: v.published, t: v.toPublish }]);
    });
    localStorage.setItem(snapKey(monthKey), JSON.stringify({ ts: Date.now(), days }));
  } catch { /* storage full or blocked: skip */ }
}

const MONTH_NAMES = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];
const WEEKDAY_LABELS = ["MO", "TU", "WE", "TH", "FR", "SA", "SU"];

// NOT d.toISOString().slice(0,10) — that converts to UTC first, and in any
// timezone ahead of UTC (e.g. IST, +5:30) a local-midnight Date always rolls
// back to the previous day once converted, silently shifting every lookup
// key, the fetch range, and the "today" highlight by one full day.
function isoDate(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}
function startOfMonth(d) { return new Date(d.getFullYear(), d.getMonth(), 1); }
function endOfMonth(d) { return new Date(d.getFullYear(), d.getMonth() + 1, 0); }

// Mon-first 7-column grid, including leading/trailing days from adjacent
// months so every row is full — those cells render dimmed and read-only.
function buildMonthGrid(monthCursor) {
  const first = startOfMonth(monthCursor);
  const last = endOfMonth(monthCursor);
  const leadingBlanks = (first.getDay() + 6) % 7; // Mon=0 ... Sun=6
  const cells = [];
  for (let i = 0; i < leadingBlanks; i++) {
    const d = new Date(first); d.setDate(d.getDate() - (leadingBlanks - i));
    cells.push({ date: d, inMonth: false });
  }
  for (let day = 1; day <= last.getDate(); day++) {
    cells.push({ date: new Date(first.getFullYear(), first.getMonth(), day), inMonth: true });
  }
  while (cells.length % 7 !== 0) {
    const d = new Date(cells[cells.length - 1].date); d.setDate(d.getDate() + 1);
    cells.push({ date: d, inMonth: false });
  }
  return cells;
}

export default function AssessmentCalendar({ S, showToast }) {
  const [monthCursor, setMonthCursor] = useState(() => startOfMonth(new Date()));
  const [bookingRows, setBookingRows] = useState([]);
  const [examSessions, setExamSessions] = useState([]);
  const [dbRangeRows, setDbRangeRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dbSyncing, setDbSyncing] = useState(false); // live DB counts still on their way
  const [freshKey, setFreshKey] = useState(null);     // month whose rows above are up to date
  const [snapshot, setSnapshot] = useState(null);     // last-seen numbers shown while loading
  const [refreshing, setRefreshing] = useState(false);
  const monthKey = isoDate(startOfMonth(monthCursor));

  // Per-month results are kept in memory so reopening a month is instant.
  // A cached month is shown immediately and re-fetched quietly once it is older
  // than CACHE_FRESH_MS, so numbers never stay stale for long.
  const reqRef = useRef(0);

  const load = useCallback(async (month) => {
    const from = isoDate(startOfMonth(month));
    const to = isoDate(endOfMonth(month));
    const reqId = ++reqRef.current;
    const isStale = () => reqId !== reqRef.current; // user already moved to another month

    const cached = MONTH_CACHE.get(from);
    if (cached) {
      setBookingRows(cached.bookings);
      setExamSessions(cached.sessions);
      setDbRangeRows(cached.db);
      setFreshKey(from);
      setLoading(false);
      if (Date.now() - cached.ts < CACHE_FRESH_MS) return;
    } else {
      // Nothing in memory: paint last visit's numbers right away if we have them.
      const snap = readSnapshot(from);
      setSnapshot(snap);
      setFreshKey(null);
      setLoading(!snap);
      setRefreshing(!!snap);
    }

    const entry = { ts: Date.now(), bookings: cached?.bookings || [], sessions: cached?.sessions || [], db: cached?.db || [] };

    // Firestore data (bookings + sessions) paints the calendar as soon as it arrives.
    const firestorePart = Promise.all([
      getBookingsForDateRange(from, to),
      getSessionsForDateRange(from, to),
    ]).then(([bookings, sessions]) => {
      entry.bookings = bookings || [];
      entry.sessions = sessions || [];
      if (isStale()) return;
      setBookingRows(entry.bookings);
      setExamSessions(entry.sessions);
      setFreshKey(from);
      setLoading(false);
      setRefreshing(false);
    });

    // Live Postgres query — bookings for a date only land in Firestore
    // once someone fetches/saves that date, so without this, future
    // (and any not-yet-synced) dates would show no bookings at all.
    // It goes through the remote server and can be slow (cold start / DB
    // connect), so it no longer blocks the calendar: its counts fill in
    // whenever they arrive, and it gives up after DB_RANGE_TIMEOUT_MS.
    setDbSyncing(true);
    const dbPart = Promise.race([
      api.get(`/api/bookings/fetch-db-range?from=${from}&to=${to}`).catch(() => null),
      new Promise(resolve => setTimeout(() => resolve(null), DB_RANGE_TIMEOUT_MS)),
    ]).then(dbRange => {
      entry.db = dbRange?.rows || [];
      if (isStale()) return;
      setDbRangeRows(entry.db);
      setDbSyncing(false);
    });

    try {
      await firestorePart;
      await dbPart;
      MONTH_CACHE.set(from, entry);
    } catch (err) {
      if (!isStale()) {
        showToast(err.message || "Failed to load calendar data.", "error");
        setLoading(false);
        setRefreshing(false);
      }
    }
  }, [showToast]);

  useEffect(() => { load(monthCursor); }, [monthCursor, load]);

  const statsByDate = useMemo(() => {
    if (freshKey !== monthKey) return snapshot || new Map();
    const map = new Map();
    const get = (date) => {
      if (!map.has(date)) map.set(date, { colleges: new Set(), bookings: 0, sessions: 0, published: 0, toPublish: 0 });
      return map.get(date);
    };
    const syncedDates = new Set();
    bookingRows.forEach(r => {
      if (!r.contestDate) return;
      syncedDates.add(r.contestDate);
      const s = get(r.contestDate);
      s.bookings++;
      if (r.campus) s.colleges.add(r.campus);
    });
    examSessions.forEach(s => {
      if (!s.dateOfAssessment) return;
      const stat = get(s.dateOfAssessment);
      stat.sessions++;
      if (s.publishStatus === "published") stat.published++;
      else stat.toPublish++;
    });
    // Fill in dates nobody has synced into Firestore yet (typically future
    // ones) straight from the live DB counts, so they aren't blank.
    dbRangeRows.forEach(r => {
      const date = r.contest_date;
      if (!date || syncedDates.has(date)) return;
      const stat = get(date);
      stat.bookings += Number(r.cnt) || 0;
      if (r.campus) stat.colleges.add(r.campus);
    });
    return map;
  }, [bookingRows, examSessions, dbRangeRows, freshKey, monthKey, snapshot]);

  // Remember this month's final numbers for the next visit.
  useEffect(() => {
    if (freshKey === monthKey && !loading && !dbSyncing) writeSnapshot(monthKey, statsByDate, monthKey.slice(0, 7));
  }, [freshKey, monthKey, loading, dbSyncing, statsByDate]);

  const grid = useMemo(() => buildMonthGrid(monthCursor), [monthCursor]);
  const todayIso = isoDate(new Date());
  const [selectedIso, setSelectedIso] = useState(null);

  // Close the detail panel on Escape, and whenever the month changes.
  useEffect(() => {
    if (!selectedIso) return;
    const onKey = (e) => { if (e.key === "Escape") setSelectedIso(null); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [selectedIso]);
  useEffect(() => { setSelectedIso(null); }, [monthCursor]);

  // Month-level totals for the summary strip (in-month dates only).
  const monthTotals = useMemo(() => {
    const prefix = isoDate(monthCursor).slice(0, 7);
    const t = { days: 0, bookings: 0, sessions: 0, published: 0, toPublish: 0 };
    statsByDate.forEach((s, date) => {
      if (!date.startsWith(prefix)) return;
      if (s.bookings > 0 || s.sessions > 0) t.days++;
      t.bookings += s.bookings;
      t.sessions += s.sessions;
      t.published += s.published;
      t.toPublish += s.toPublish;
    });
    return t;
  }, [statsByDate, monthCursor]);

  const maxBookings = useMemo(() => {
    const prefix = isoDate(monthCursor).slice(0, 7);
    let max = 0;
    statsByDate.forEach((s, date) => { if (date.startsWith(prefix)) max = Math.max(max, s.bookings); });
    return max;
  }, [statsByDate, monthCursor]);

  const isCurrentMonth = isoDate(monthCursor).slice(0, 7) === todayIso.slice(0, 7);
  const shiftMonth = (delta) => setMonthCursor(m => new Date(m.getFullYear(), m.getMonth() + delta, 1));

  const selectedStat = selectedIso ? statsByDate.get(selectedIso) : null;
  const selectedDate = selectedIso ? new Date(`${selectedIso}T00:00:00`) : null;

  return (
    <div style={{ animation: "fadeIn 0.2s ease" }}>
      <style>{CAL_CSS}</style>

      <div style={S.header}>
        <span style={S.headerTitle}>Assessment Calendar</span>
        <div className="ac-nav">
          <button className="ac-today-btn" disabled={isCurrentMonth} onClick={() => setMonthCursor(startOfMonth(new Date()))}>Today</button>
          <div className="ac-seg">
            <button className="ac-seg-btn" aria-label="Previous month" onClick={() => shiftMonth(-1)}><Chevron dir="left" /></button>
            <span className="ac-month-label">
              {MONTH_NAMES[monthCursor.getMonth()]} <span>{monthCursor.getFullYear()}</span>
            </span>
            <button className="ac-seg-btn" aria-label="Next month" onClick={() => shiftMonth(1)}><Chevron dir="right" /></button>
          </div>
        </div>
      </div>

      <div style={S.body}>
        {/* ── Month summary ── */}
        <div className="ac-summary">
          <SummaryTile icon="calendar" tone="teal" label="Assessment days" value={monthTotals.days} loading={loading} />
          <SummaryTile icon="users" tone="blue" label="Bookings" value={monthTotals.bookings} loading={loading} />
          <SummaryTile icon="layers" tone="violet" label="Sessions" value={monthTotals.sessions} loading={loading} />
          <div className="ac-tile ac-tone-green">
            <span className="ac-tile-icon"><TileIcon name="check" /></span>
            <div className="ac-tile-main">
              <div className="ac-tile-label">Published</div>
              <div className="ac-tile-value">
                {loading ? "—" : monthTotals.sessions ? `${Math.round((monthTotals.published / monthTotals.sessions) * 100)}%` : "—"}
                {!loading && monthTotals.toPublish > 0 && (
                  <span className="ac-tile-note">{fmt(monthTotals.toPublish)} pending</span>
                )}
              </div>
              <ProgressBar done={loading ? 0 : monthTotals.published} total={loading ? 0 : monthTotals.sessions} />
            </div>
          </div>
        </div>

        {/* ── Calendar grid ── */}
        <div className="ac-card">
          <div className="ac-card-head">
            <div className="ac-card-title">
              {MONTH_NAMES[monthCursor.getMonth()]} {monthCursor.getFullYear()}
              <span>{loading ? "Loading…" : `${monthTotals.days} assessment ${monthTotals.days === 1 ? "day" : "days"}`}</span>
            </div>
            <div className="ac-legend">
              <span><i className="ac-dot ac-dot-done" />All published</span>
              <span><i className="ac-dot ac-dot-pending" />Pending publish</span>
              <span><i className="ac-vol-key" />Bookings vs busiest day</span>
            </div>
          </div>

          <div className="ac-grid">
            {WEEKDAY_LABELS.map((w, i) => (
              <div key={w} className={`ac-weekday${i >= 5 ? " ac-weekend" : ""}`}>{w}</div>
            ))}
            {grid.map(({ date, inMonth }, idx) => {
              const iso = isoDate(date);
              const stat = inMonth ? statsByDate.get(iso) : null;
              const hasData = !!stat && (stat.bookings > 0 || stat.sessions > 0);
              const isToday = iso === todayIso;
              const isWeekend = idx % 7 >= 5;
              const collegeCount = stat ? stat.colleges.size : 0;
              const allPublished = hasData && stat.sessions > 0 && stat.toPublish === 0;
              const volume = hasData && !loading && maxBookings ? Math.max(6, (stat.bookings / maxBookings) * 100) : 0;

              const cls = ["ac-cell"];
              if (!inMonth) cls.push("ac-out");
              if (isWeekend) cls.push("ac-cell-weekend");
              if (hasData) cls.push("ac-has-data");
              if (isToday) cls.push("ac-is-today");
              if (selectedIso === iso) cls.push("ac-selected");

              const open = () => hasData && setSelectedIso(iso === selectedIso ? null : iso);

              return (
                <div key={iso} className={cls.join(" ")}
                  role={hasData ? "button" : undefined}
                  tabIndex={hasData ? 0 : undefined}
                  aria-label={hasData ? `${date.toDateString()}: ${stat.bookings} bookings, ${stat.sessions} sessions` : undefined}
                  onClick={open}
                  onKeyDown={e => { if (hasData && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); open(); } }}>

                  <div className="ac-cell-top">
                    <span className={`ac-daynum${isToday ? " ac-today" : ""}`}>{date.getDate()}</span>
                    {hasData && !loading && stat.sessions > 0 && (
                      <span className={`ac-chip ${allPublished ? "ac-chip-done" : "ac-chip-pending"}`}
                        title={allPublished ? "All sessions published" : `${stat.toPublish} sessions pending`}>
                        <i className={`ac-dot ${allPublished ? "ac-dot-done" : "ac-dot-pending"}`} />
                        <b>{allPublished ? "Published" : `${stat.toPublish} pending`}</b>
                      </span>
                    )}
                  </div>

                  {hasData && !loading && (
                    <div className="ac-cell-body">
                      <div className="ac-bookings">
                        <span className="ac-bookings-num">{fmt(stat.bookings)}</span>
                        <span className="ac-bookings-label">bookings</span>
                      </div>
                      <div className="ac-meta">
                        {collegeCount > 0 && <span>{collegeCount} {collegeCount === 1 ? "college" : "colleges"}</span>}
                        {collegeCount > 0 && stat.sessions > 0 && <em />}
                        {stat.sessions > 0 && <span>{fmt(stat.sessions)} {stat.sessions === 1 ? "session" : "sessions"}</span>}
                      </div>
                    </div>
                  )}

                  {volume > 0 && <div className="ac-vol"><i style={{ width: `${volume}%` }} /></div>}
                </div>
              );
            })}
          </div>

          {loading && <div className="ac-loading"><span />Loading month…</div>}

          <div className="ac-foot">
            {(dbSyncing || refreshing) && !loading && <span className="ac-syncing"><i />{refreshing ? "Updating with latest data…" : "Fetching live bookings…"}</span>}
            <span className="ac-legend-hint">Click a day for colleges and session details</span>
          </div>
        </div>
      </div>

      {/* ── Day detail panel ── */}
      {selectedStat && selectedDate && (
        <>
          <div className="ac-scrim" onClick={() => setSelectedIso(null)} />
          <aside className="ac-panel" role="dialog" aria-label="Day details">
            <div className="ac-panel-head">
              <div>
                <div className="ac-panel-kicker">{selectedDate.toLocaleDateString("en-IN", { weekday: "long" })}</div>
                <div className="ac-panel-title">
                  {selectedDate.toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" })}
                </div>
              </div>
              <button className="ac-icon-btn" aria-label="Close" onClick={() => setSelectedIso(null)}>✕</button>
            </div>

            <div className="ac-panel-body">
              <div className="ac-panel-stats">
                <PanelStat label="Bookings" value={selectedStat.bookings} color="#3b82f6" />
                <PanelStat label="Sessions" value={selectedStat.sessions} color="#7c3aed" />
                <PanelStat label="Published" value={selectedStat.published} color="#00a87e" />
                <PanelStat label="To publish" value={selectedStat.toPublish} color="#d97706" />
              </div>

              {selectedStat.sessions > 0 && (
                <div className="ac-panel-progress">
                  <div className="ac-panel-progress-row">
                    <span>Publish progress</span>
                    <b>{Math.round((selectedStat.published / selectedStat.sessions) * 100)}%</b>
                  </div>
                  <ProgressBar done={selectedStat.published} total={selectedStat.sessions} />
                </div>
              )}

              <div className="ac-panel-section">Colleges <span>{selectedStat.colleges.size}</span></div>
              <ol className="ac-panel-list">
                {[...selectedStat.colleges].sort().map(n => <li key={n}>{n}</li>)}
              </ol>
            </div>
          </aside>
        </>
      )}
    </div>
  );
}

// ── Small presentational helpers ──────────────────────────────────────────────

const fmt = (n) => Number(n || 0).toLocaleString("en-IN");

function Chevron({ dir }) {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <path d={dir === "left" ? "M15 18l-6-6 6-6" : "M9 18l6-6-6-6"} />
    </svg>
  );
}

function TileIcon({ name }) {
  const p = { width: 18, height: 18, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round", strokeLinejoin: "round" };
  if (name === "calendar") return (<svg {...p}><rect x="3" y="4" width="18" height="18" rx="2" /><line x1="16" y1="2" x2="16" y2="6" /><line x1="8" y1="2" x2="8" y2="6" /><line x1="3" y1="10" x2="21" y2="10" /></svg>);
  if (name === "users") return (<svg {...p}><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M23 21v-2a4 4 0 0 0-3-3.87" /><path d="M16 3.13a4 4 0 0 1 0 7.75" /></svg>);
  if (name === "layers") return (<svg {...p}><polygon points="12 2 2 7 12 12 22 7 12 2" /><polyline points="2 17 12 22 22 17" /><polyline points="2 12 12 17 22 12" /></svg>);
  return (<svg {...p}><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" /><polyline points="22 4 12 14.01 9 11.01" /></svg>);
}

function ProgressBar({ done, total }) {
  const pct = total ? Math.min(100, (done / total) * 100) : 0;
  const color = total && done >= total ? "#00c896" : "#f5a623";
  return (
    <div className="ac-bar">
      <div style={{ width: `${pct}%`, background: color }} />
    </div>
  );
}

function SummaryTile({ icon, tone, label, value, loading }) {
  return (
    <div className={`ac-tile ac-tone-${tone}`}>
      <span className="ac-tile-icon"><TileIcon name={icon} /></span>
      <div className="ac-tile-main">
        <div className="ac-tile-label">{label}</div>
        <div className="ac-tile-value">{loading ? "—" : fmt(value)}</div>
      </div>
    </div>
  );
}

function PanelStat({ label, value, color }) {
  return (
    <div className="ac-pstat" style={{ "--tone": color }}>
      <div className="ac-pstat-value" style={{ color }}>{fmt(value)}</div>
      <div className="ac-pstat-label">{label}</div>
    </div>
  );
}

const CAL_CSS = `
  .ac-nav { margin-left: auto; display: flex; align-items: center; gap: 10px; padding: 14px 0; }
  .ac-seg { display: inline-flex; align-items: center; background: #fff; border: 1px solid #e2e8f0; border-radius: 12px;
    padding: 3px; box-shadow: 0 1px 2px rgba(15,23,42,.04); }
  .ac-seg-btn { width: 32px; height: 32px; display: inline-flex; align-items: center; justify-content: center; border-radius: 9px;
    border: none; background: transparent; color: #475569; cursor: pointer; }
  .ac-seg-btn:hover { background: #f1f5f9; color: #0f172a; }
  .ac-month-label { font-family: 'Inter', sans-serif; font-weight: 600; font-size: 14.5px; color: #334155;
    min-width: 138px; text-align: center; letter-spacing: -0.2px; }
  .ac-month-label span { color: #94a3b8; font-weight: 600; }
  .ac-icon-btn { width: 32px; height: 32px; display: inline-flex; align-items: center; justify-content: center;
    border-radius: 9px; border: 1px solid #e2e8f0; background: #fff; color: #475569; cursor: pointer; font-size: 12px; }
  .ac-icon-btn:hover { background: #f8fafc; border-color: #cbd5e1; color: #0f172a; }
  .ac-today-btn { height: 38px; padding: 0 16px; border-radius: 12px; border: 1px solid #bfeedd; background: #f0fdf9;
    color: #047857; font: 700 12.5px 'Inter', sans-serif; cursor: pointer; }
  .ac-today-btn:disabled { background: #f8fafc; border-color: #e2e8f0; color: #a0aec0; }

  /* Summary tiles */
  .ac-summary { display: grid; grid-template-columns: repeat(4, 1fr); gap: 16px; margin-bottom: 20px; }
  .ac-tile { display: flex; align-items: center; gap: 14px; background: #fff; border: 1px solid #e2e8f0; border-radius: 14px;
    padding: 18px 20px; box-shadow: 0 1px 2px rgba(15,23,42,.04), 0 4px 14px rgba(15,23,42,.03); }
  .ac-tile-icon { width: 42px; height: 42px; border-radius: 12px; flex-shrink: 0; display: inline-flex; align-items: center; justify-content: center;
    background: var(--tint); color: var(--ink); }
  .ac-tone-teal { --tint: #e6faf4; --ink: #00a87e; }
  .ac-tone-blue { --tint: #e8f1ff; --ink: #2563eb; }
  .ac-tone-violet { --tint: #f1eaff; --ink: #7c3aed; }
  .ac-tone-green { --tint: #e6faf4; --ink: #059669; }
  .ac-tile-main { min-width: 0; flex: 1; }
  .ac-tile-label { font: 600 10.5px 'Inter', sans-serif; letter-spacing: .08em; text-transform: uppercase; color: #94a3b8; }
  .ac-tile-value { font: 600 26px 'Inter', sans-serif; color: #334155; letter-spacing: -0.8px; margin-top: 3px; line-height: 1.1;
    display: flex; align-items: baseline; gap: 8px; font-variant-numeric: tabular-nums; }
  .ac-tile-note { font: 600 11px 'Inter', sans-serif; color: #d97706; letter-spacing: 0; }
  .ac-tile .ac-bar { margin-top: 10px; }

  /* Calendar card */
  .ac-card { position: relative; background: #fff; border: 1px solid #e2e8f0; border-radius: 16px; padding: 20px;
    box-shadow: 0 1px 2px rgba(15,23,42,.04), 0 6px 20px rgba(15,23,42,.04); }
  .ac-card-head { display: flex; align-items: center; justify-content: space-between; gap: 16px; flex-wrap: wrap; margin-bottom: 16px; padding: 0 2px; }
  .ac-card-title { font: 600 17px 'Inter', sans-serif; color: #334155; letter-spacing: -0.4px; display: flex; align-items: baseline; gap: 10px; }
  .ac-card-title span { font: 500 12.5px 'Inter', sans-serif; color: #94a3b8; letter-spacing: 0; }
  .ac-legend { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; font: 600 11px 'Inter', sans-serif; color: #64748b; }
  .ac-legend span { display: inline-flex; align-items: center; gap: 7px; padding: 5px 11px; border-radius: 999px; background: #f8fafc; border: 1px solid #edf1f6; }
  .ac-vol-key { width: 22px; height: 4px; border-radius: 4px; background: linear-gradient(90deg, #00c896, #5eead4); display: inline-block; }

  .ac-grid { display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); border: 1px solid #e8edf3; border-radius: 12px; overflow: hidden; }
  .ac-weekday { padding: 11px 14px; font: 700 10.5px 'Inter', sans-serif; letter-spacing: .12em; color: #64748b;
    background: #f8fafc; border-bottom: 1px solid #e8edf3; }
  .ac-weekday.ac-weekend { color: #a0aec0; }

  .ac-cell { position: relative; min-height: 124px; padding: 10px 12px 14px; display: flex; flex-direction: column; background: #fff;
    border-right: 1px solid #eef2f6; border-bottom: 1px solid #eef2f6; outline: none; overflow: hidden;
    transition: background-color .15s ease, box-shadow .15s ease; }
  .ac-grid > .ac-cell:nth-child(7n) { border-right: none; }
  .ac-cell-weekend { background: #fbfcfe; }
  .ac-has-data { cursor: pointer; }
  .ac-has-data:hover { background: #f4fcf9; box-shadow: inset 0 0 0 1.5px #86e0c5; z-index: 1; }
  .ac-has-data:focus-visible { box-shadow: inset 0 0 0 2px #00c896; }
  .ac-selected, .ac-selected:hover { background: #effcf7; box-shadow: inset 0 0 0 2px #00c896; z-index: 1; }
  .ac-out { background: #fafbfc; }
  .ac-out .ac-daynum { color: #cbd5e1; }
  .ac-is-today::before { content: ""; position: absolute; left: 0; right: 0; top: 0; height: 3px; background: linear-gradient(90deg, #00c896, #34d9b0); }

  .ac-cell-top { display: flex; align-items: center; justify-content: space-between; gap: 6px; min-height: 24px; }
  .ac-daynum { font: 600 12.5px 'Inter', sans-serif; color: #475569; min-width: 24px; height: 24px; padding: 0 2px;
    display: inline-flex; align-items: center; justify-content: center; border-radius: 999px; }
  .ac-today { background: #00c896; color: #fff; font-weight: 700; box-shadow: 0 2px 8px rgba(0,200,150,.4); }

  .ac-chip { display: inline-flex; align-items: center; gap: 5px; padding: 3px 8px 3px 7px; border-radius: 999px; white-space: nowrap; }
  .ac-chip b { font: 700 10px 'Inter', sans-serif; letter-spacing: .01em; }
  .ac-chip-done { background: #e6faf3; color: #047857; }
  .ac-chip-pending { background: #fff4e0; color: #b45309; }

  .ac-cell-body { flex: 1; display: flex; flex-direction: column; justify-content: center; gap: 5px; padding-top: 4px; animation: fadeIn .2s ease; }
  .ac-bookings { display: flex; align-items: baseline; gap: 6px; }
  .ac-bookings-num { font: 600 22px 'Inter', sans-serif; color: #334155; letter-spacing: -0.9px; line-height: 1; font-variant-numeric: tabular-nums; }
  .ac-bookings-label { font: 500 11px 'Inter', sans-serif; color: #94a3b8; }
  .ac-meta { display: flex; align-items: center; flex-wrap: wrap; gap: 4px 8px; font: 500 11px 'Inter', sans-serif; color: #64748b; }
  .ac-meta em { width: 3px; height: 3px; border-radius: 50%; background: #cbd5e1; }

  .ac-vol { position: absolute; left: 12px; right: 12px; bottom: 7px; height: 4px; border-radius: 4px; background: #eef2f6; overflow: hidden; }
  .ac-vol i { display: block; height: 100%; border-radius: 4px; background: linear-gradient(90deg, #00c896, #5eead4); transition: width .5s ease; }

  .ac-bar { height: 7px; background: #eef2f7; border-radius: 999px; overflow: hidden; }
  .ac-bar > div { height: 100%; border-radius: 999px; transition: width .4s ease; }

  .ac-loading { position: absolute; inset: 74px 20px 56px; display: flex; align-items: center; justify-content: center; gap: 10px;
    background: rgba(255,255,255,.72); border-radius: 12px; font: 500 13px 'Inter', sans-serif; color: #64748b; }
  .ac-loading span { width: 16px; height: 16px; border-radius: 50%; border: 2px solid #d1f5e9; border-top-color: #00c896;
    animation: acSpin .8s linear infinite; }
  @keyframes acSpin { to { transform: rotate(360deg); } }

  .ac-foot { display: flex; align-items: center; gap: 18px; margin-top: 14px; padding: 0 4px; font: 500 11.5px 'Inter', sans-serif; color: #64748b; }
  .ac-dot { width: 8px; height: 8px; border-radius: 50%; display: inline-block; flex-shrink: 0; }
  .ac-dot-done { background: #00c896; }
  .ac-dot-pending { background: #f5a623; }
  .ac-syncing { display: inline-flex; align-items: center; gap: 7px; color: #64748b; }
  .ac-syncing i { width: 10px; height: 10px; border-radius: 50%; border: 2px solid #d1f5e9; border-top-color: #00c896; animation: acSpin .8s linear infinite; display: inline-block; }
  .ac-legend-hint { margin-left: auto; color: #a0aec0; }

  /* Day detail panel */
  .ac-scrim { position: fixed; inset: 0; background: rgba(15,23,42,.22); z-index: 300; animation: fadeIn .15s ease; }
  .ac-panel { position: fixed; top: 0; right: 0; bottom: 0; width: 400px; max-width: 92vw; background: #fff; z-index: 301;
    box-shadow: -16px 0 40px rgba(15,23,42,.14); overflow-y: auto; animation: acSlideIn .22s cubic-bezier(.2,.8,.2,1); }
  @keyframes acSlideIn { from { transform: translateX(24px); opacity: 0; } to { transform: none; opacity: 1; } }
  .ac-panel-head { display: flex; align-items: flex-start; justify-content: space-between; padding: 24px 26px 20px;
    background: linear-gradient(135deg, #ecfdf7 0%, #f8fffc 60%, #fff 100%); border-bottom: 1px solid #e3f6ee; }
  .ac-panel-kicker { font: 700 11px 'Inter', sans-serif; letter-spacing: .1em; text-transform: uppercase; color: #00a87e; }
  .ac-panel-title { font: 600 21px 'Inter', sans-serif; color: #334155; letter-spacing: -0.5px; margin-top: 5px; }
  .ac-panel-body { padding: 22px 26px 28px; }
  .ac-panel-stats { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
  .ac-pstat { position: relative; border: 1px solid #edf1f6; border-radius: 12px; padding: 14px 14px 12px; background: #fff; overflow: hidden; }
  .ac-pstat::before { content: ""; position: absolute; left: 0; top: 0; bottom: 0; width: 3px; background: var(--tone); }
  .ac-pstat-value { font: 800 24px 'Inter', sans-serif; letter-spacing: -0.7px; font-variant-numeric: tabular-nums; }
  .ac-pstat-label { font: 600 10.5px 'Inter', sans-serif; letter-spacing: .07em; text-transform: uppercase; color: #94a3b8; margin-top: 3px; }
  .ac-panel-progress { margin-top: 16px; padding: 14px 16px; border-radius: 12px; background: #f8fafc; border: 1px solid #edf1f6; }
  .ac-panel-progress-row { display: flex; justify-content: space-between; margin-bottom: 9px; font: 600 12px 'Inter', sans-serif; color: #475569; }
  .ac-panel-progress-row b { color: #0f172a; font-weight: 800; }
  .ac-panel-section { display: flex; align-items: center; gap: 8px; margin: 26px 0 10px; font: 700 11px 'Inter', sans-serif;
    letter-spacing: .09em; text-transform: uppercase; color: #64748b; }
  .ac-panel-section span { background: #f1f5f9; color: #475569; border-radius: 999px; padding: 2px 9px; letter-spacing: 0; }
  .ac-panel-list { list-style: none; counter-reset: ac; display: flex; flex-direction: column; gap: 4px; }
  .ac-panel-list li { counter-increment: ac; display: flex; align-items: center; gap: 12px; padding: 10px 12px; border-radius: 10px;
    border: 1px solid #f1f5f9; font: 500 13px 'Inter', sans-serif; color: #1e293b; }
  .ac-panel-list li:hover { background: #f8fafc; border-color: #e8edf3; }
  .ac-panel-list li::before { content: counter(ac); flex-shrink: 0; width: 22px; height: 22px; border-radius: 7px; background: #f1eaff; color: #7c3aed;
    display: inline-flex; align-items: center; justify-content: center; font: 700 10.5px 'Inter', sans-serif; }

  @media (max-width: 1300px) { .ac-chip b { display: none; } .ac-chip { padding: 0; background: none; } }
  @media (max-width: 1100px) { .ac-summary { grid-template-columns: repeat(2, 1fr); } .ac-legend-hint { display: none; } }
  @media (max-width: 700px) {
    .ac-nav { margin-left: 0; width: 100%; justify-content: space-between; padding: 0 0 14px; }
    .ac-seg { flex: 1; justify-content: space-between; }
    .ac-card { padding: 12px; border-radius: 14px; }
    .ac-card-head { margin-bottom: 12px; }
    .ac-card-title span { display: none; }
    .ac-tile { padding: 14px; gap: 10px; }
    .ac-tile-icon { width: 34px; height: 34px; }
    .ac-tile-value { font-size: 20px; }
    .ac-cell { min-height: 66px; padding: 6px 4px 10px; align-items: center; }
    .ac-weekday { padding: 8px 2px; text-align: center; font-size: 9.5px; letter-spacing: .05em; }
    .ac-cell-top { justify-content: center; position: relative; width: 100%; }
    .ac-chip { position: absolute; top: 0; right: 0; }
    .ac-bookings-num { font-size: 13px; letter-spacing: -0.3px; }
    .ac-bookings-label, .ac-meta { display: none; }
    .ac-cell-body { align-items: center; padding-top: 2px; }
    .ac-vol { left: 6px; right: 6px; bottom: 4px; height: 3px; }
    .ac-legend span { padding: 4px 9px; }
    .ac-panel { width: 100%; max-width: 100vw; }
  }
`;
