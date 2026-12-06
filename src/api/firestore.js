import { db } from "../firebase";
import {
  collection, doc, getDoc, getDocs, setDoc, addDoc, updateDoc, deleteDoc,
  query, where, orderBy, limit, writeBatch, arrayUnion, arrayRemove,
} from "firebase/firestore";

export function cutoffDate() {
  return new Date(Date.now() - 90 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

// ── In-memory read cache (per browser tab session) ──────────────────────────
// Some collections (scheduled interviews, badge-eligible students, invited
// emails) are read in full on every visit to their tab, which re-runs the
// same expensive query every time a route component remounts on navigation.
// This cache makes a repeat visit reuse the last result instead of re-reading
// Firestore; write functions below invalidate the relevant key so the data
// never goes stale, and callers can pass force=true (e.g. a "Refresh" button)
// to always bypass it.
const _readCache = new Map();
function cacheInvalidate(prefix) {
  for (const key of _readCache.keys()) if (key.startsWith(prefix)) _readCache.delete(key);
}
async function cachedRead(key, force, fetcher) {
  if (!force && _readCache.has(key)) return _readCache.get(key);
  const data = await fetcher();
  _readCache.set(key, data);
  return data;
}

// ── Users ─────────────────────────────────────────────────────────────────────

export async function getMyProfile(uid) {
  const userSnap = await getDoc(doc(db, "users", uid));
  if (!userSnap.exists()) return null;
  const profile = { id: userSnap.id, ...userSnap.data() };
  let pages = [];
  if (profile.role) {
    const roleSnap = await getDoc(doc(db, "roles", profile.role));
    if (roleSnap.exists()) pages = roleSnap.data().pages || [];
  }
  return { profile, pages };
}

export async function createUserProfile(uid, data) {
  const existing = await getDoc(doc(db, "users", uid));
  if (existing.exists()) return { created: false, status: existing.data().status };
  await setDoc(doc(db, "users", uid), data);
  return { created: true, status: data.status };
}

export async function getAllUsers() {
  const snap = await getDocs(query(collection(db, "users"), limit(500)));
  return snap.docs.map(d => ({ id: d.id, ...d.data() }));
}

export async function updateUser(id, data) {
  await updateDoc(doc(db, "users", id), data);
}

export async function deleteUser(id) {
  await deleteDoc(doc(db, "users", id));
}

// ── Roles ─────────────────────────────────────────────────────────────────────

export async function getAllRoles() {
  const snap = await getDocs(query(collection(db, "roles"), limit(100)));
  return snap.docs.map(d => ({ id: d.id, ...d.data() }));
}

export async function createRole(key, name, pages) {
  await setDoc(doc(db, "roles", key), {
    key, name, pages: pages || [],
    createdAt: new Date().toISOString(),
  });
}

export async function updateRole(id, data) {
  await updateDoc(doc(db, "roles", id), data);
}

export async function deleteRole(id) {
  const snap = await getDoc(doc(db, "roles", id));
  if (snap.exists() && snap.data().isSystem) throw new Error("Cannot delete a system role");
  await deleteDoc(doc(db, "roles", id));
}

// ── Assessments ───────────────────────────────────────────────────────────────

export async function getAssessments() {
  const snap = await getDocs(query(collection(db, "assessments"), limit(500)));
  return snap.docs.map(d => ({ id: d.id, ...d.data() }));
}

export async function createAssessment(data) {
  const ref = await addDoc(collection(db, "assessments"), data);
  return ref.id;
}

export async function updateAssessment(id, data) {
  await updateDoc(doc(db, "assessments", id), data);
}

export async function deleteAssessment(id) {
  await deleteDoc(doc(db, "assessments", id));
}

// ── Config ────────────────────────────────────────────────────────────────────

export async function getConfig() {
  const snap = await getDoc(doc(db, "config", "main"));
  if (!snap.exists()) return { skills: [], levels: [] };
  const d = snap.data();
  return { skills: d.skills || [], levels: d.levels || [] };
}

export async function addSkill(skill) {
  await updateDoc(doc(db, "config", "main"), { skills: arrayUnion(skill.trim()) });
}

export async function removeSkill(skill) {
  await updateDoc(doc(db, "config", "main"), { skills: arrayRemove(skill) });
}

export async function addLevel(level) {
  await updateDoc(doc(db, "config", "main"), { levels: arrayUnion(level.trim().toUpperCase()) });
}

export async function removeLevel(level) {
  await updateDoc(doc(db, "config", "main"), { levels: arrayRemove(level) });
}

// ── Bookings ──────────────────────────────────────────────────────────────────

export async function getBookings() {
  const q = query(
    collection(db, "bookingRows"),
    where("contestDate", ">=", cutoffDate()),
    orderBy("contestDate", "asc"),
  );
  const snap = await getDocs(q);
  return snap.docs.map(d => ({ id: d.id, ...d.data() }));
}

export async function bulkSaveBookings(bookingOps, newSessions, batchId) {
  const now = new Date().toISOString();
  const CHUNK = 499;

  for (let i = 0; i < bookingOps.length; i += CHUNK) {
    const batch = writeBatch(db);
    for (const op of bookingOps.slice(i, i + CHUNK)) {
      const ref = op.id
        ? doc(db, "bookingRows", op.id)
        : doc(collection(db, "bookingRows"));
      const data = { ...op.data, uploadBatchId: batchId, uploadedAt: now };
      op.type === "update" ? batch.update(ref, data) : batch.set(ref, data);
    }
    await batch.commit();
  }

  for (let i = 0; i < newSessions.length; i += CHUNK) {
    const batch = writeBatch(db);
    for (const s of newSessions.slice(i, i + CHUNK)) {
      batch.set(doc(collection(db, "examSessions")), {
        ...s, publishStatus: "pending", uploadBatchId: batchId, uploadedAt: now,
      });
    }
    await batch.commit();
  }
}

export async function getBookingsForDate(date) {
  const q = query(collection(db, "bookingRows"), where("contestDate", "==", date));
  const snap = await getDocs(q);
  return snap.docs.map(d => ({ id: d.id, ...d.data() }));
}

export async function getBookingsForDateRange(from, to) {
  const q = query(
    collection(db, "bookingRows"),
    where("contestDate", ">=", from),
    where("contestDate", "<=", to),
  );
  const snap = await getDocs(q);
  return snap.docs.map(d => ({ id: d.id, ...d.data() }));
}

export async function deleteBooking(id) {
  await deleteDoc(doc(db, "bookingRows", id));
}

export async function bulkDeleteBookings(ids) {
  for (let i = 0; i < ids.length; i += 499) {
    const batch = writeBatch(db);
    for (const id of ids.slice(i, i + 499)) batch.delete(doc(db, "bookingRows", id));
    await batch.commit();
  }
}

// ── Exam Sessions ─────────────────────────────────────────────────────────────

export async function getSessions() {
  const q = query(
    collection(db, "examSessions"),
    where("dateOfAssessment", ">=", cutoffDate()),
    orderBy("dateOfAssessment", "asc"),
  );
  const snap = await getDocs(q);
  return snap.docs.map(d => ({ id: d.id, ...d.data() }));
}

export async function getPublishedSessions() {
  const snap = await getDocs(query(
    collection(db, "examSessions"),
    where("publishStatus", "==", "published"),
    where("dateOfAssessment", ">=", cutoffDate()),
    orderBy("dateOfAssessment", "asc"),
  ));
  return snap.docs.map(d => ({ id: d.id, ...d.data() }));
}

export async function getAllSessionsForDate(date) {
  const snap = await getDocs(query(
    collection(db, "examSessions"),
    where("dateOfAssessment", "==", date),
  ));
  return snap.docs.map(d => ({ id: d.id, ...d.data() }));
}

export async function getSessionsForDateRange(from, to) {
  const snap = await getDocs(query(
    collection(db, "examSessions"),
    where("dateOfAssessment", ">=", from),
    where("dateOfAssessment", "<=", to),
  ));
  return snap.docs.map(d => ({ id: d.id, ...d.data() }));
}

export async function updateSession(id, data) {
  await updateDoc(doc(db, "examSessions", id), data);
}

export async function deleteSession(id) {
  await deleteDoc(doc(db, "examSessions", id));
}

export async function bulkDeleteSessions(ids) {
  for (let i = 0; i < ids.length; i += 499) {
    const batch = writeBatch(db);
    for (const id of ids.slice(i, i + 499)) batch.delete(doc(db, "examSessions", id));
    await batch.commit();
  }
}

export async function bulkUpdateSessionsFromCsv(csvRows, onProgress) {
  const snap = await getDocs(query(
    collection(db, "examSessions"),
    where("dateOfAssessment", ">=", cutoffDate()),
    orderBy("dateOfAssessment", "asc"),
  ));
  const byExamId = new Map();
  snap.docs.forEach(d => {
    const uid = d.data().uniqueExamId;
    if (uid) byExamId.set(uid.trim(), d.id);
  });

  const toUpdate = csvRows.filter(r => r.uniqueExamId && byExamId.has(r.uniqueExamId.trim()));
  const notFound  = csvRows.length - toUpdate.length;

  for (let i = 0; i < toUpdate.length; i++) {
    const row    = toUpdate[i];
    const docId  = byExamId.get(row.uniqueExamId.trim());
    const update = { publishStatus: "published", publishedAt: new Date().toISOString(), publishError: null };
    if (row.topinAssessmentId) update.topinAssessmentId = row.topinAssessmentId;
    if (row.assessmentLink)    update.assessmentLink    = row.assessmentLink;
    if (row.viewAssessmentUrl) update.viewAssessmentUrl = row.viewAssessmentUrl;
    if (row.viewDetailsUrl)    update.viewDetailsUrl    = row.viewDetailsUrl;
    await updateDoc(doc(db, "examSessions", docId), update);
    onProgress?.(i + 1, toUpdate.length);
  }

  return { updated: toUpdate.length, notFound };
}

export async function bulkSyncFromStudentsCsv(csvRows, onProgress) {
  const now = new Date().toISOString();

  // Build per-examId link data (first row with links wins)
  const sessionUpdates = new Map();
  for (const row of csvRows) {
    if (!row.uniqueExamId) continue;
    if (!sessionUpdates.has(row.uniqueExamId)) {
      sessionUpdates.set(row.uniqueExamId, {
        userAssessmentLink: row.userAssessmentLink || null,
        configLink:         row.configLink || null,
        detailsLink:        row.detailsLink || null,
      });
    }
  }

  // Fetch examSessions + bookingRows up front so the combined row count is
  // known before processing starts (needed to report live "X of Y" progress).
  const [sessionsSnap, bookingsSnap] = await Promise.all([
    getDocs(query(
      collection(db, "examSessions"),
      where("dateOfAssessment", ">=", cutoffDate()),
      orderBy("dateOfAssessment", "asc"),
    )),
    getDocs(query(
      collection(db, "bookingRows"),
      where("contestDate", ">=", cutoffDate()),
      orderBy("contestDate", "asc"),
    )),
  ]);

  const sessionDocMap = new Map();
  sessionsSnap.docs.forEach(d => {
    const uid = d.data().uniqueExamId;
    if (uid) sessionDocMap.set(uid.trim(), d.id);
  });

  const byNiatId     = new Map();
  const byStudentUid = new Map();
  bookingsSnap.docs.forEach(d => {
    const data = d.data();
    if (data.niatId)     byNiatId.set(data.niatId.trim(), d.id);
    if (data.studentUid) byStudentUid.set(data.studentUid.trim(), d.id);
  });

  const sessionExamIds = [...sessionUpdates.keys()].filter(uid => sessionDocMap.has(uid.trim()));
  const rowsToUpdate   = csvRows.filter(r => r.inviteStatus === "sent" || r.inviteStatus === "failed");

  let sessionsUpdated  = 0;
  let sessionsNotFound = sessionUpdates.size - sessionExamIds.length;
  let studentsUpdated  = 0;
  let studentsNotFound = 0;

  const total = sessionExamIds.length + rowsToUpdate.length;
  let done = 0;

  // Update examSessions: mark published + fill links
  for (const examId of sessionExamIds) {
    const docId  = sessionDocMap.get(examId.trim());
    const links  = sessionUpdates.get(examId);
    const update = { publishStatus: "published", publishedAt: now, publishError: null };
    if (links.userAssessmentLink) update.assessmentLink    = links.userAssessmentLink;
    if (links.configLink)         update.viewAssessmentUrl = links.configLink;
    if (links.detailsLink)        update.viewDetailsUrl    = links.detailsLink;
    await updateDoc(doc(db, "examSessions", docId), update);
    sessionsUpdated++;
    onProgress?.(++done, total);
  }

  // Update bookingRows: set inviteStatus for sent/failed rows
  for (const row of rowsToUpdate) {
    const docId = (row.niatId     && byNiatId.get(row.niatId.trim()))
               || (row.studentUid && byStudentUid.get(row.studentUid.trim()));
    if (!docId) { studentsNotFound++; onProgress?.(++done, total); continue; }
    const update = row.inviteStatus === "sent"
      ? { inviteStatus: "sent", invitedAt: now, inviteError: null }
      : { inviteStatus: "failed" };
    await updateDoc(doc(db, "bookingRows", docId), update);
    studentsUpdated++;
    onProgress?.(++done, total);
  }

  return { sessionsUpdated, sessionsNotFound, studentsUpdated, studentsNotFound };
}

// ── Settings ──────────────────────────────────────────────────────────────────

export async function getSettings() {
  const snap = await getDoc(doc(db, "settings", "automation"));
  return snap.exists() ? snap.data() : {};
}

export async function saveSettings(data) {
  await setDoc(doc(db, "settings", "automation"), data, { merge: true });
}

// ── Interviews ────────────────────────────────────────────────────────────────

export async function getInterviews(userEmail, isAdmin, force = false) {
  const key = `interviews:${isAdmin ? "admin" : (userEmail || "").toLowerCase()}`;
  return cachedRead(key, force, async () => {
    const snap = isAdmin
      ? await getDocs(query(
          collection(db, "scheduledInterviews"),
          where("interviewDate", ">=", cutoffDate()),
          orderBy("interviewDate", "asc"),
        ))
      : await getDocs(query(
          collection(db, "scheduledInterviews"),
          where("panelistEmail", "==", (userEmail || "").toLowerCase()),
          where("interviewDate", ">=", cutoffDate()),
          orderBy("interviewDate", "asc"),
        ));
    return snap.docs.map(d => ({ id: d.id, ...d.data() }));
  });
}

export async function bulkCreateInterviews(rows) {
  const now = new Date().toISOString();
  for (let i = 0; i < rows.length; i += 499) {
    const batch = writeBatch(db);
    for (const row of rows.slice(i, i + 499)) {
      batch.set(doc(collection(db, "scheduledInterviews")), { ...row, uploadedAt: now });
    }
    await batch.commit();
  }
  cacheInvalidate("interviews:");
}

// ── Completed Interviews (NIAT, synced from Interview Coordinator) ─────────────

export async function getCompletedNiatInterviews(force = false) {
  return cachedRead("completedNiatInterviews", force, async () => {
    const snap = await getDocs(collection(db, "completedNiatInterviews"));
    return snap.docs.map(d => ({ id: d.id, ...d.data() }));
  });
}

// ── Pre-invited Emails ────────────────────────────────────────────────────────

export async function getInvitedEmails(force = false) {
  return cachedRead("invitedEmails", force, async () => {
    const snap = await getDocs(collection(db, "invitedEmails"));
    return snap.docs.map(d => ({ id: d.id, ...d.data() }));
  });
}

export async function addInvitedEmail(email, role, invitedBy) {
  const norm = email.toLowerCase().trim();
  const existing = await getDoc(doc(db, "invitedEmails", norm));
  if (existing.exists()) throw new Error("This email is already in the invite list.");
  await setDoc(doc(db, "invitedEmails", norm), {
    email: norm, role, invitedBy,
    invitedAt: new Date().toISOString(),
  });
  cacheInvalidate("invitedEmails");
}

export async function removeInvitedEmail(id) {
  await deleteDoc(doc(db, "invitedEmails", id));
  cacheInvalidate("invitedEmails");
}

export async function checkInvitedEmail(email) {
  const snap = await getDoc(doc(db, "invitedEmails", email.toLowerCase().trim()));
  if (!snap.exists()) return null;
  return { id: snap.id, ...snap.data() };
}

// ── Badge Eligibility ─────────────────────────────────────────────────────────

export async function getBadgeConfig() {
  const snap = await getDoc(doc(db, "badgeConfig", "main"));
  if (!snap.exists()) return { tracks: [], levels: [] };
  const d = snap.data();
  return { tracks: d.tracks || [], levels: d.levels || [] };
}

export async function addBadgeTrack(track) {
  await setDoc(doc(db, "badgeConfig", "main"), { tracks: arrayUnion(track.trim()) }, { merge: true });
}

export async function removeBadgeTrack(track) {
  await setDoc(doc(db, "badgeConfig", "main"), { tracks: arrayRemove(track) }, { merge: true });
}

export async function addBadgeLevel(level) {
  await setDoc(doc(db, "badgeConfig", "main"), { levels: arrayUnion(level.trim()) }, { merge: true });
}

export async function removeBadgeLevel(level) {
  await setDoc(doc(db, "badgeConfig", "main"), { levels: arrayRemove(level) }, { merge: true });
}

export async function getBadgeEligibleStudents(force = false) {
  return cachedRead("badgeEligibleStudents", force, async () => {
    const snap = await getDocs(collection(db, "badgeEligibleStudents"));
    return snap.docs.map(d => ({ id: d.id, ...d.data() }));
  });
}

export async function bulkSaveBadgeStudents(rows, mode) {
  const now = new Date().toISOString();
  if (mode === "replace") {
    const combos = new Set(rows.map(r => `${r.track}||${r.level}`));
    const snap = await getDocs(collection(db, "badgeEligibleStudents"));
    const toDelete = snap.docs.filter(d => {
      const x = d.data(); return combos.has(`${x.track}||${x.level}`);
    });
    for (let i = 0; i < toDelete.length; i += 499) {
      const batch = writeBatch(db);
      toDelete.slice(i, i + 499).forEach(d => batch.delete(d.ref));
      await batch.commit();
    }
    for (let i = 0; i < rows.length; i += 499) {
      const batch = writeBatch(db);
      rows.slice(i, i + 499).forEach(row =>
        batch.set(doc(collection(db, "badgeEligibleStudents")), { ...row, uploadedAt: now })
      );
      await batch.commit();
    }
    cacheInvalidate("badgeEligibleStudents");
    return { added: rows.length, skipped: 0, replaced: toDelete.length };
  } else {
    const snap = await getDocs(collection(db, "badgeEligibleStudents"));
    const existing = new Set(snap.docs.map(d => {
      const x = d.data(); return `${x.track}||${x.level}||${x.studentUid}`;
    }));
    const newRows = rows.filter(r => !existing.has(`${r.track}||${r.level}||${r.studentUid}`));
    for (let i = 0; i < newRows.length; i += 499) {
      const batch = writeBatch(db);
      newRows.slice(i, i + 499).forEach(row =>
        batch.set(doc(collection(db, "badgeEligibleStudents")), { ...row, uploadedAt: now })
      );
      await batch.commit();
    }
    cacheInvalidate("badgeEligibleStudents");
    return { added: newRows.length, skipped: rows.length - newRows.length, replaced: 0 };
  }
}

export async function deleteBadgeStudents(track, level) {
  const q = (track && level)
    ? query(collection(db, "badgeEligibleStudents"), where("track", "==", track), where("level", "==", level))
    : track
    ? query(collection(db, "badgeEligibleStudents"), where("track", "==", track))
    : collection(db, "badgeEligibleStudents");
  const snap = await getDocs(q);
  for (let i = 0; i < snap.docs.length; i += 499) {
    const batch = writeBatch(db);
    snap.docs.slice(i, i + 499).forEach(d => batch.delete(d.ref));
    await batch.commit();
  }
  cacheInvalidate("badgeEligibleStudents");
  return snap.docs.length;
}

// ── Logs ──────────────────────────────────────────────────────────────────────

export async function createLog(data) {
  await addDoc(collection(db, "logs"), {
    ...data,
    createdAt: new Date().toISOString(),
  });
}

// ── Invite (client-side) ──────────────────────────────────────────────────────

const INVITE_BATCH_SIZE = 20;

async function callInviteAPIBatch(endpoint, apiKey, studentUids, assessmentId) {
  const payload = { candidate_user_ids: studentUids, assessment_id: assessmentId };
  let lastErr;
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "X-API-KEY": apiKey, "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const text = await res.text().catch(() => "");
      let json = {};
      try { json = JSON.parse(text); } catch {}
      if (res.ok || res.status < 500) return { ok: res.ok, status: res.status, json };
      lastErr = new Error(`HTTP ${res.status}`);
    } catch (err) { lastErr = err; }
    if (attempt < 3) await new Promise(r => setTimeout(r, 500 * 2 ** (attempt - 1)));
  }
  throw lastErr;
}

export async function runInvite(apiEndpoint, apiToken, date, onProgress, cancelRef) {
  const now = new Date().toISOString();

  onProgress("info", "Fetching bookings from Firestore…");
  let bookingsSnap, sessionsSnap;

  if (date) {
    [bookingsSnap, sessionsSnap] = await Promise.all([
      getDocs(query(collection(db, "bookingRows"), where("contestDate", "==", date))),
      getDocs(query(collection(db, "examSessions"), where("publishStatus", "==", "published"))),
    ]);
  } else {
    // Filter by cutoffDate to avoid reading historical rows
    [bookingsSnap, sessionsSnap] = await Promise.all([
      getDocs(query(collection(db, "bookingRows"), where("contestDate", ">=", cutoffDate()), orderBy("contestDate", "asc"))),
      getDocs(query(collection(db, "examSessions"), where("publishStatus", "==", "published"))),
    ]);
  }

  const bookings = bookingsSnap.docs.map(d => ({ firestoreId: d.id, ...d.data() }));
  const sessionMap = new Map();
  sessionsSnap.docs.forEach(d => {
    const s = d.data();
    if (s.sessionKey && s.topinAssessmentId) sessionMap.set(s.sessionKey, s.topinAssessmentId);
  });

  const toInvite = bookings.filter(b => b.inviteStatus !== "sent" && b.sessionKey && sessionMap.has(b.sessionKey));
  const blocked  = bookings.filter(b => b.inviteStatus !== "sent" && b.sessionKey && !sessionMap.has(b.sessionKey));

  if (blocked.length) onProgress("warn", `${blocked.length} student(s) skipped — session not published`);
  if (toInvite.length === 0) {
    onProgress("success", "All eligible students already invited.");
    onProgress("done", "Invite complete — 0 invites", { sent: 0, failed: 0 });
    return;
  }

  const groups = new Map();
  for (const b of toInvite) {
    const aid = sessionMap.get(b.sessionKey);
    if (!groups.has(aid)) groups.set(aid, []);
    groups.get(aid).push(b);
  }
  onProgress("info", `Sending ${toInvite.length} invite(s) across ${groups.size} assessment(s)…`);

  let sent = 0, failed = 0;
  for (const [assessmentId, students] of groups) {
    const totalBatches = Math.ceil(students.length / INVITE_BATCH_SIZE);
    for (let i = 0; i < students.length; i += INVITE_BATCH_SIZE) {
      if (cancelRef?.current) { onProgress("warn", "Cancelled."); break; }
      const batch = students.slice(i, i + INVITE_BATCH_SIZE);
      onProgress("info", `Batch ${Math.floor(i / INVITE_BATCH_SIZE) + 1}/${totalBatches} — ${batch.length} students`);
      try {
        const { ok, status, json } = await callInviteAPIBatch(apiEndpoint, apiToken, batch.map(b => b.studentUid), assessmentId);
        const fbBatch = writeBatch(db);
        if (ok) {
          const failedUids = new Set((json.failed_users_details || []).map(f => String(f.user_id || "").trim()));
          for (const b of batch) {
            if (failedUids.has(b.studentUid)) {
              const reason = (json.failed_users_details || []).find(f => String(f.user_id) === b.studentUid)?.reason || "Failed";
              fbBatch.update(doc(db, "bookingRows", b.firestoreId), { inviteStatus: "failed", inviteError: reason });
              failed++;
            } else {
              fbBatch.update(doc(db, "bookingRows", b.firestoreId), { inviteStatus: "sent", invitedAt: now, inviteError: null });
              sent++;
            }
          }
        } else {
          const errorMsg = json.res_status || `HTTP ${status}`;
          onProgress("error", `  Batch failed: ${errorMsg}`);
          for (const b of batch) { fbBatch.update(doc(db, "bookingRows", b.firestoreId), { inviteStatus: "failed", inviteError: errorMsg }); failed++; }
        }
        await fbBatch.commit();
      } catch (err) {
        onProgress("error", `  Batch error: ${err.message}`);
        const fbBatch = writeBatch(db);
        for (const b of batch) { fbBatch.update(doc(db, "bookingRows", b.firestoreId), { inviteStatus: "failed", inviteError: err.message }); failed++; }
        await fbBatch.commit().catch(() => {});
      }
      if (i + INVITE_BATCH_SIZE < students.length) {
        await new Promise(r => setTimeout(r, 2000));
      }
    }
    if (cancelRef?.current) break;
  }
  onProgress("done", `Invite complete — ${sent} sent, ${failed} failed`, { sent, failed });
}
