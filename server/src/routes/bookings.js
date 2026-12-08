import { Router } from "express";
import pg from "pg";
import { requireAuth } from "../middleware/auth.js";

const { Client } = pg;
const router = Router();
router.use(requireAuth);

// Fetch contest bookings from Replit/Neon Postgres — the only endpoint kept server-side
router.get("/fetch-db", async (req, res) => {
  const { date } = req.query;
  if (!date) return res.status(400).json({ error: "date query param required (YYYY-MM-DD)" });
  const rawConn = process.env.CONTEST_BOOKINGS_DB_URL;
  if (!rawConn) return res.status(500).json({ error: "CONTEST_BOOKINGS_DB_URL not configured on server" });

  const client = new Client({
    connectionString: rawConn.replace(/\?.*$/, ""),
    ssl: { rejectUnauthorized: false },
  });
  try {
    await client.connect();
    const result = await client.query(
      `SELECT cr.booking_id, cr.student_uid, cr.skill,
              cr.skill_level::text AS skill_level,
              cr.contest_link, cr.classroom_details, cr.registered_at,
              cs.campus, cs.contest_date, cs.time_slot
       FROM contest_registrations cr
       JOIN contest_slots cs ON cr.contest_slot_id = cs.id
       WHERE cs.contest_date = $1
         AND cr.is_cancelled = false
         AND cs.is_active    = true
         AND cs.is_deleted   = false
       ORDER BY cs.time_slot, cr.booking_id`,
      [date],
    );
    res.json({ rows: result.rows, columns: result.fields.map(f => f.name), count: result.rowCount });
  } catch (err) {
    res.status(500).json({ error: err.message });
  } finally {
    await client.end().catch(() => {});
  }
});

// Date-range booking counts, straight from Postgres — used by the Assessment
// Calendar so future dates show real numbers even before anyone has synced
// that day's bookings into Firestore (which only happens on-demand per date).
router.get("/fetch-db-range", async (req, res) => {
  const { from, to } = req.query;
  if (!from || !to) return res.status(400).json({ error: "from and to query params required (YYYY-MM-DD)" });
  const rawConn = process.env.CONTEST_BOOKINGS_DB_URL;
  if (!rawConn) return res.status(500).json({ error: "CONTEST_BOOKINGS_DB_URL not configured on server" });

  const client = new Client({
    connectionString: rawConn.replace(/\?.*$/, ""),
    ssl: { rejectUnauthorized: false },
  });
  try {
    await client.connect();
    const result = await client.query(
      `SELECT to_char(cs.contest_date, 'YYYY-MM-DD') AS contest_date, cs.campus, COUNT(*) AS cnt
       FROM contest_registrations cr
       JOIN contest_slots cs ON cr.contest_slot_id = cs.id
       WHERE cs.contest_date BETWEEN $1 AND $2
         AND cr.is_cancelled = false
         AND cs.is_active    = true
         AND cs.is_deleted   = false
       GROUP BY cs.contest_date, cs.campus
       ORDER BY cs.contest_date`,
      [from, to],
    );
    res.json({ rows: result.rows });
  } catch (err) {
    res.status(500).json({ error: err.message });
  } finally {
    await client.end().catch(() => {});
  }
});

export default router;
