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
          {!isCurrentMonth && (
            <button className="ac-today-btn" onClick={() => setMonthCursor(startOfMonth(new Date()))}>Today</button>
          )}
          <button className="ac-icon-btn" aria-label="Previous month" onClick={() => shiftMonth(-1)}>
            <Chevron dir="left" />
          </button>
          <span className="ac-month-label">
            {MONTH_NAMES[monthCursor.getMonth()]} <span>{monthCursor.getFullYear()}</span>
          </span>
          <button className="ac-icon-btn" aria-label="Next month" onClick={() => shiftMonth(1)}>
            <Chevron dir="right" />
          </button>
        </div>
      </div>

      <div style={S.body}>
        {/* ── Month summary ── */}
        <div className="ac-summary">
          <SummaryTile label="Assessment days" value={monthTotals.days} loading={loading} />
          <SummaryTile label="Bookings" value={monthTotals.bookings} accent="#3b82f6" loading={loading} />
          <SummaryTile label="Sessions" value={monthTotals.sessions} accent="#7c3aed" loading={loading} />
          <div className="ac-tile">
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

        {/* ── Calendar grid ── */}
        <div className="ac-card">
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
              const tint = hasData && !loading && maxBookings ? 0.04 + 0.18 * (stat.bookings / maxBookings) : 0;

              const cls = ["ac-cell"];
              if (!inMonth) cls.push("ac-out");
              if (isWeekend) cls.push("ac-cell-weekend");
              if (hasData) cls.push("ac-has-data");
              if (selectedIso === iso) cls.push("ac-selected");

              const open = () => hasData && setSelectedIso(iso === selectedIso ? null : iso);

              return (
                <div key={iso} className={cls.join(" ")}
                  style={tint ? { backgroundColor: `rgba(0, 200, 150, ${tint.toFixed(3)})` } : undefined}
                  role={hasData ? "button" : undefined}
                  tabIndex={hasData ? 0 : undefined}
                  aria-label={hasData ? `${date.toDateString()}: ${stat.bookings} bookings, ${stat.sessions} sessions` : undefined}
                  onClick={open}
                  onKeyDown={e => { if (hasData && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); open(); } }}>

                  <div className="ac-cell-top">
                    <span className={`ac-daynum${isToday ? " ac-today" : ""}`}>{date.getDate()}</span>
                    {hasData && !loading && stat.sessions > 0 && (
                      <span className={`ac-dot ${allPublished ? "ac-dot-done" : "ac-dot-pending"}`}
                        title={allPublished ? "All sessions published" : `${stat.toPublish} sessions pending`} />
                    )}
                  </div>

                  {hasData && !loading && (
                    <div className="ac-cell-body">
                      <span className="ac-bookings-num">{fmt(stat.bookings)}</span>
                      <span className="ac-bookings-label">bookings</span>
                      {collegeCount > 0 && (
                        <span className="ac-college-count">{collegeCount} {collegeCount === 1 ? "college" : "colleges"}</span>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {loading && <div className="ac-loading"><span />Loading month…</div>}

          <div className="ac-legend">
            <span><i className="ac-dot ac-dot-done" />All published</span>
            <span><i className="ac-dot ac-dot-pending" />Pending publish</span>
            <span><i className="ac-scale" />Darker = more bookings</span>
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

            <div className="ac-panel-stats">
              <PanelStat label="Bookings" value={selectedStat.bookings} color="#3b82f6" />
              <PanelStat label="Sessions" value={selectedStat.sessions} color="#7c3aed" />
              <PanelStat label="Published" value={selectedStat.published} color="#00a87e" />
              <PanelStat label="To publish" value={selectedStat.toPublish} color="#d97706" />
            </div>

            {selectedStat.sessions > 0 && (
              <div className="ac-panel-progress">
                <ProgressBar done={selectedStat.published} total={selectedStat.sessions} />
                <span>{Math.round((selectedStat.published / selectedStat.sessions) * 100)}% of sessions published</span>
              </div>
            )}

            <div className="ac-panel-section">Colleges · {selectedStat.colleges.size}</div>
            <ol className="ac-panel-list">
              {[...selectedStat.colleges].sort().map(n => <li key={n}>{n}</li>)}
            </ol>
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

function ProgressBar({ done, total }) {
  const pct = total ? Math.min(100, (done / total) * 100) : 0;
  const color = total && done >= total ? "#00c896" : "#f5a623";
  return (
    <div className="ac-bar">
      <div style={{ width: `${pct}%`, background: color }} />
    </div>
  );
}

function SummaryTile({ label, value, accent = "#0f172a", loading }) {
  return (
    <div className="ac-tile">
      <div className="ac-tile-label">{label}</div>
      <div className="ac-tile-value" style={{ color: accent }}>{loading ? "—" : fmt(value)}</div>
    </div>
  );
}

function PanelStat({ label, value, color }) {
  return (
    <div className="ac-pstat">
      <div className="ac-pstat-value" style={{ color }}>{fmt(value)}</div>
      <div className="ac-pstat-label">{label}</div>
    </div>
  );
}

const CAL_CSS = `
  .ac-nav { margin-left: auto; display: flex; align-items: center; gap: 8px; padding: 14px 0; }
  .ac-month-label { font-family: 'Inter', sans-serif; font-weight: 700; font-size: 15px; color: #0f172a;
    min-width: 150px; text-align: center; letter-spacing: -0.2px; }
  .ac-month-label span { color: #94a3b8; font-weight: 600; }
  .ac-icon-btn { width: 32px; height: 32px; display: inline-flex; align-items: center; justify-content: center;
    border-radius: 8px; border: 1px solid #e2e8f0; background: #fff; color: #475569; cursor: pointer;
    font-size: 12px; transition: background .15s, border-color .15s, color .15s; }
  .ac-icon-btn:hover { background: #f8fafc; border-color: #cbd5e1; color: #0f172a; }
  .ac-today-btn { height: 32px; padding: 0 12px; border-radius: 8px; border: 1px solid #c7f0e3; background: #f0fdf9;
    color: #059669; font: 600 12px 'Inter', sans-serif; cursor: pointer; margin-right: 4px; }
  .ac-today-btn:hover { background: #dcfce7; }

  .ac-summary { display: grid; grid-template-columns: repeat(4, 1fr); gap: 14px; margin-bottom: 18px; }
  .ac-tile { background: #fff; border: 1px solid #e2e8f0; border-radius: 12px; padding: 16px 18px;
    box-shadow: 0 1px 3px rgba(15,23,42,0.04); }
  .ac-tile-label { font: 600 10.5px 'Inter', sans-serif; letter-spacing: .07em; text-transform: uppercase; color: #94a3b8; }
  .ac-tile-value { font: 800 24px 'Inter', sans-serif; color: #0f172a; letter-spacing: -0.5px; margin-top: 6px;
    display: flex; align-items: baseline; gap: 8px; }
  .ac-tile-note { font: 600 11px 'Inter', sans-serif; color: #d97706; letter-spacing: 0; }
  .ac-tile .ac-bar { margin-top: 10px; }

  .ac-card { position: relative; background: #fff; border: 1px solid #e2e8f0; border-radius: 14px; padding: 18px;
    box-shadow: 0 1px 4px rgba(15,23,42,0.04); }
  .ac-grid { display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); border: 1px solid #edf1f6;
    border-radius: 10px; overflow: hidden; }
  .ac-weekday { padding: 10px 12px; font: 700 10.5px 'Inter', sans-serif; letter-spacing: .1em; color: #94a3b8;
    background: #fafbfd; border-bottom: 1px solid #edf1f6; }
  .ac-weekday.ac-weekend { color: #b8c2d1; }

  .ac-cell { position: relative; min-height: 112px; padding: 10px 12px 12px; display: flex; flex-direction: column; background: #fff;
    border-right: 1px solid #f1f4f8; border-bottom: 1px solid #f1f4f8; outline: none;
    transition: background-color .14s ease, box-shadow .14s ease; }
  .ac-grid > .ac-cell:nth-child(7n) { border-right: none; }
  .ac-cell-weekend { background: #fcfdfe; }
  .ac-cell:hover { box-shadow: inset 0 0 0 1px #7fdcc0; }
  .ac-has-data { cursor: pointer; }
  .ac-has-data:focus-visible { box-shadow: inset 0 0 0 2px #00c896; }
  .ac-selected, .ac-selected:hover { box-shadow: inset 0 0 0 2px #00c896; }
  .ac-out { background: #fbfcfd; }
  .ac-out:hover { background: #fbfcfd; box-shadow: none; }
  .ac-out .ac-daynum { color: #cbd5e1; }

  .ac-cell-top { display: flex; align-items: center; justify-content: space-between; gap: 6px; }
  .ac-daynum { font: 600 12.5px 'Inter', sans-serif; color: #334155; min-width: 24px; height: 24px;
    display: inline-flex; align-items: center; justify-content: center; border-radius: 999px; }
  .ac-today { background: #00c896; color: #fff; font-weight: 700; box-shadow: 0 2px 6px rgba(0,200,150,.35); }
  .ac-cell-body { flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: center;
    gap: 2px; animation: fadeIn .2s ease; }
  .ac-bookings-num { font: 800 22px 'Inter', sans-serif; color: #0f172a; letter-spacing: -0.6px; line-height: 1.1; }
  .ac-bookings-label { font: 500 10.5px 'Inter', sans-serif; color: #64748b; }
  .ac-college-count { margin-top: 6px; font: 500 10.5px 'Inter', sans-serif; color: #64748b; }

  .ac-bar { height: 6px; background: #eef2f7; border-radius: 999px; overflow: hidden; }
  .ac-bar > div { height: 100%; border-radius: 999px; transition: width .4s ease; }

  .ac-loading { position: absolute; inset: 18px; display: flex; align-items: center; justify-content: center; gap: 10px;
    background: rgba(255,255,255,.7); border-radius: 10px; font: 500 13px 'Inter', sans-serif; color: #64748b; }
  .ac-loading span { width: 16px; height: 16px; border-radius: 50%; border: 2px solid #d1f5e9; border-top-color: #00c896;
    animation: acSpin .8s linear infinite; }
  @keyframes acSpin { to { transform: rotate(360deg); } }

  .ac-legend { display: flex; align-items: center; gap: 18px; margin-top: 14px; padding: 0 4px;
    font: 500 11.5px 'Inter', sans-serif; color: #64748b; }
  .ac-legend span { display: inline-flex; align-items: center; gap: 6px; }
  .ac-dot { width: 8px; height: 8px; border-radius: 50%; display: inline-block; flex-shrink: 0; }
  .ac-dot-done { background: #00c896; }
  .ac-dot-pending { background: #f5a623; }
  .ac-scale { width: 34px; height: 8px; border-radius: 4px; display: inline-block;
    background: linear-gradient(90deg, rgba(0,200,150,.04), rgba(0,200,150,.34)); border: 1px solid #e2e8f0; }
  .ac-syncing { color: #64748b; }
  .ac-syncing i { width: 10px; height: 10px; border-radius: 50%; border: 2px solid #d1f5e9; border-top-color: #00c896; animation: acSpin .8s linear infinite; display: inline-block; }
  .ac-legend-hint { margin-left: auto; color: #a0aec0; }

  .ac-scrim { position: fixed; inset: 0; background: rgba(15,23,42,.18); z-index: 300; animation: fadeIn .15s ease; }
  .ac-panel { position: fixed; top: 0; right: 0; bottom: 0; width: 380px; max-width: 92vw; background: #fff; z-index: 301;
    box-shadow: -12px 0 32px rgba(15,23,42,.12); padding: 24px 26px; overflow-y: auto;
    animation: acSlideIn .22s cubic-bezier(.2,.8,.2,1); }
  @keyframes acSlideIn { from { transform: translateX(24px); opacity: 0; } to { transform: none; opacity: 1; } }
  .ac-panel-head { display: flex; align-items: flex-start; justify-content: space-between; margin-bottom: 20px; }
  .ac-panel-kicker { font: 600 11px 'Inter', sans-serif; letter-spacing: .08em; text-transform: uppercase; color: #00a87e; }
  .ac-panel-title { font: 800 20px 'Inter', sans-serif; color: #0f172a; letter-spacing: -0.4px; margin-top: 4px; }
  .ac-panel-stats { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
  .ac-pstat { border: 1px solid #edf1f6; border-radius: 10px; padding: 12px 14px; background: #fcfdfe; }
  .ac-pstat-value { font: 800 20px 'Inter', sans-serif; letter-spacing: -0.4px; }
  .ac-pstat-label { font: 600 10.5px 'Inter', sans-serif; letter-spacing: .06em; text-transform: uppercase; color: #94a3b8; margin-top: 2px; }
  .ac-panel-progress { margin-top: 16px; display: flex; flex-direction: column; gap: 6px;
    font: 500 11.5px 'Inter', sans-serif; color: #64748b; }
  .ac-panel-section { margin: 24px 0 10px; font: 700 11px 'Inter', sans-serif; letter-spacing: .08em;
    text-transform: uppercase; color: #64748b; }
  .ac-panel-list { list-style: none; counter-reset: ac; display: flex; flex-direction: column; gap: 2px; }
  .ac-panel-list li { counter-increment: ac; display: flex; gap: 10px; padding: 8px 10px; border-radius: 8px;
    font: 500 13px 'Inter', sans-serif; color: #1e293b; }
  .ac-panel-list li:hover { background: #f8fafc; }
  .ac-panel-list li::before { content: counter(ac, decimal-leading-zero); font: 500 11px 'DM Mono', monospace;
    color: #a78bfa; padding-top: 2px; }

  @media (max-width: 1100px) { .ac-summary { grid-template-columns: repeat(2, 1fr); } }
  @media (max-width: 700px) {
    .ac-nav { margin-left: 0; width: 100%; justify-content: space-between; padding: 0 0 14px; }
    .ac-card { padding: 10px; }
    .ac-cell { min-height: 64px; padding: 6px 4px; }
    .ac-weekday { padding: 8px 2px; text-align: center; font-size: 9.5px; }
    .ac-cell-top { justify-content: center; position: relative; }
    .ac-cell-top .ac-dot { position: absolute; top: 0; right: 0; width: 6px; height: 6px; }
    .ac-bookings-num { font-size: 13px; }
    .ac-bookings-label, .ac-college-count { display: none; }
    .ac-legend { flex-wrap: wrap; gap: 8px 14px; }
    .ac-legend-hint { margin-left: 0; width: 100%; }
    .ac-panel { width: 100%; max-width: 100vw; }
  }
`;
