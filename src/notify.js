/**
 * Ready-notification outbox (§11).
 *
 *  - the outbox row is written in the SAME transaction as the milestone
 *    transition, so a tester is never notified by a side effect that can be lost
 *  - delivery is at-least-once with provider-side deduplication, NOT exactly-once:
 *    `dedupe_key` prevents duplicate rows, and is also handed to the provider as
 *    its idempotency key (and as the Message-ID) so a retry after a crash does not
 *    send a second mail (RGM-020 / RGM2-007)
 *  - the recipient's membership is re-checked at send time, so someone removed
 *    while delivery was backlogged is not mailed (RGM3-010)
 */
import { claimOutbox, ClaimPolicy } from './claim.js';

/** Test double: records what would have been delivered. */
export const RecordingSender = () => {
  const sent = [];
  return {
    name: 'recording',
    sent,
    async send(msg) { sent.push(msg); return { messageId: `msg-${sent.length}` }; }
  };
};

/** Always fails, for retry/backoff tests. */
export const FailingSender = (message = 'smtp down') => ({
  name: 'failing',
  async send() { throw new Error(message); }
});

/**
 * Queue one notification per active tester. Call INSIDE the transition
 * transaction. `generation` is the milestone's ready_count, so a legitimate
 * second readiness cycle is not suppressed as a duplicate (RGM3-011).
 */
export async function enqueueReadyNotifications(db, {
  projectId, milestoneId, generation, milestoneCode = null
}) {
  // The name goes in here rather than through the caller's argument list: every
  // mail needs it now, and this is the one enqueue that did not already have the
  // project row. Read in the same transaction, so a rename mid-flight cannot
  // mean the notice describes a project by a name that no longer matches.
  const proj = await db.query(`SELECT name FROM projects WHERE id = $1`, [projectId]);
  const projectName = proj.rows[0]?.name ?? null;

  const recipients = await db.query(
    `SELECT user_id FROM active_memberships WHERE project_id = $1 AND role = 'tester'`,
    [projectId]);

  let queued = 0;
  for (const r of recipients.rows) {
    const key = `milestone.ready:${milestoneId}:gen${generation}:${r.user_id}`;
    const res = await db.query(
      `INSERT INTO notifications_outbox
         (kind, project_id, subject_id, recipient_id, dedupe_key, payload)
       VALUES ('milestone.ready', $1, $2, $3, $4, $5)
       ON CONFLICT (dedupe_key) DO NOTHING
       RETURNING id`,
      [projectId, milestoneId, r.user_id, key,
        JSON.stringify({ milestoneCode, generation, projectName })]);
    queued += res.rows.length;
  }
  return { recipients: recipients.rows.length, queued };
}

const backoffSeconds = (attempts) => Math.min(300, 2 ** Math.min(attempts, 8));

/**
 * Queue one mail per bug event: the reporter addressed in `To:` — the person
 * the event is asking something of — and everyone else who needs to know on
 * `cc_recipients`. One addressed mail beats N separate copies: no mailbox gets
 * the same notice three times, and recipients can see they are not alone in
 * being told.
 *
 * Call INSIDE the transition transaction, so a crash cannot mark a bug fixed
 * without queueing the notice that says so.
 *
 * The attempt number is part of the dedupe key: a genuinely new fix cycle
 * notifies again, while a retry of the same transition stays one message.
 *
 * The reporter leads the audience, ahead of the watchers: "fixed — awaiting
 * verification" is the notice that asks *them* to verify, and their address was
 * never required to be typed into the watcher list. A fix that notified nobody
 * because a developer forgot to attach an address was a fix the tester never
 * came back to check. Same shape as the question flow: the reporter rides as a
 * user id (delivery re-checks the membership), watchers as bare addresses.
 */
export async function enqueueRetestNotifications(db, {
  projectId, bugId, code, titleVi = null, projectName = null, attempt
}) {
  const who = await db.query(
    `SELECT b.reporter_id, u.email AS reporter_email,
            b.retest_assignee_id AS assignee_id, a.email AS assignee_email
       FROM bugs b
       LEFT JOIN users u ON u.id = b.reporter_id
       LEFT JOIN users a ON a.id = b.retest_assignee_id
      WHERE b.id = $1`, [bugId]);
  const reporterId = who.rows[0]?.reporter_id ?? null;
  const reporterEmail = who.rows[0]?.reporter_email ?? null;

  const watchers = await db.query(
    `SELECT email FROM bug_watchers WHERE bug_id = $1 ORDER BY added_at, email`, [bugId]);

  const audience = [];
  const seen = new Set();
  const add = (email, userId = null) => {
    const key = String(email ?? '').toLowerCase();
    if (!key || seen.has(key)) return;
    seen.add(key);
    audience.push({ userId, email });
  };
  add(reporterEmail, reporterId);            // first = primary: the one asked to verify
  // The assigned tester is being asked to verify too, and need not be the reporter:
  // without this the notice went to the filer while the person told to check it was
  // never mailed. Not added to the bug's visible address list — this is an audience,
  // not a standing subscription.
  add(who.rows[0]?.assignee_email, who.rows[0]?.assignee_id ?? null);
  for (const w of watchers.rows) add(w.email);
  if (!audience.length) return { recipients: 0, queued: 0 };

  const [primary, ...cc] = audience;
  const payload = JSON.stringify({ code, title: titleVi, projectName, attempt });
  const res = await db.query(
    `INSERT INTO notifications_outbox
       (kind, project_id, subject_id, recipient_id, recipient_email, cc_recipients,
        dedupe_key, payload)
     VALUES ('bug.retest', $1, $2, $3, $4, $5::jsonb, $6, $7)
     ON CONFLICT (dedupe_key) DO NOTHING
     RETURNING id`,
    [projectId, bugId, primary.userId,
      primary.userId ? null : primary.email,
      JSON.stringify(cc.map((c) => c.userId ? { userId: c.userId, email: c.email } : c.email)),
      `bug.retest:${bugId}:attempt${attempt}`, payload]);
  return { recipients: audience.length, queued: res.rows.length };
}

/** The whole audience of a question, deduplicated, asker excluded, in order. */
async function questionAudience(db, { projectId, bugId, reporterId, reporterEmail, askerId }) {
  let askerEmail = null;
  if (askerId) {
    const a = await db.query('SELECT email FROM users WHERE id = $1', [askerId]);
    askerEmail = a.rows[0]?.email ?? null;
  }

  const members = await db.query(
    `SELECT u.id AS user_id, u.email
       FROM active_memberships m JOIN users u ON u.id = m.user_id
      WHERE m.project_id = $1 AND m.role IN ('developer', 'admin')
      ORDER BY u.email`, [projectId]);
  const watchers = await db.query(
    `SELECT email FROM bug_watchers WHERE bug_id = $1 ORDER BY added_at, email`, [bugId]);

  // The asker needs no copy of its own question — and in life the asker is an
  // agent whose address is not a mailbox at all: mailing it produced a 550 that
  // retried its way to parked (seen on the first production run).
  const audience = [];
  const seen = new Set();
  const add = (userId, email) => {
    if (askerId && userId === askerId) return;
    const key = String(email ?? '').toLowerCase();
    if (askerEmail && key === String(askerEmail).toLowerCase()) return;
    if (!key || seen.has(key)) return;
    seen.add(key);
    audience.push({ userId, email });
  };
  add(reporterId, reporterEmail);            // first = primary: the one who knows
  for (const m of members.rows) add(m.user_id, m.email);
  for (const w of watchers.rows) add(null, w.email);
  return audience;
}

/**
 * Queue "someone working this bug needs an answer" as ONE mail: the reporter in
 * `To:`, the project's developers and the bug's own address list on Cc.
 *
 * A question that reaches one person who is off shift is a question nobody
 * answers, so the whole audience is addressed — but in a single message, not
 * one message per person. People ride as user ids where they have accounts (so
 * delivery re-checks the membership, RGM3-010) and as bare addresses otherwise.
 */
export async function enqueueQuestionNotifications(db, {
  projectId, bugId, questionId, code, titleVi = null, projectName = null, question = null,
  askerId = null
}) {
  const who = await db.query(
    `SELECT b.reporter_id, u.email AS reporter_email
       FROM bugs b LEFT JOIN users u ON u.id = b.reporter_id
      WHERE b.id = $1`, [bugId]);

  const audience = await questionAudience(db, {
    projectId, bugId,
    reporterId: who.rows[0]?.reporter_id ?? null,
    reporterEmail: who.rows[0]?.reporter_email ?? null,
    askerId
  });
  if (!audience.length) return { recipients: 0, queued: 0 };

  const payload = JSON.stringify({ code, title: titleVi, projectName, questionId, question });
  const [primary, ...cc] = audience;
  const res = await db.query(
    `INSERT INTO notifications_outbox
       (kind, project_id, subject_id, recipient_id, recipient_email, cc_recipients,
        dedupe_key, payload)
     VALUES ('bug.question', $1, $2, $3, $4, $5::jsonb, $6, $7)
     ON CONFLICT (dedupe_key) DO NOTHING
     RETURNING id`,
    [projectId, bugId, primary.userId, primary.userId ? null : primary.email,
      // The primary's bare address is already covered by the re-check; cc rows
      // carry userId where they have one so delivery can re-check those too.
      JSON.stringify(cc.map((c) => c.userId ? { userId: c.userId, email: c.email } : c.email)),
      `bug.question:${questionId}`, payload]);

  return { recipients: audience.length, queued: res.rows.length };
}

/**
 * Tell the people involved that a bug moved.
 *
 * A comment or a status change is the thing everyone actually wants to hear about, and
 * neither mailed at all. Mailing each one the moment it happens would be 330 mails a
 * month on current volume — people stop reading those. So this coalesces: the first
 * change opens a row that waits `windowMs`, later changes append to it, and the worker
 * sends one message per bug per window.
 *
 * Who: the reporter, the bug's addresses, and the project's developers and admins —
 * everyone except whoever made the change, who evidently already knows.
 */
export async function enqueueActivityNotifications(db, {
  projectId, bugId, code, titleVi, projectName, event, actorEmail, windowMs = 600000
}) {
  if (!event?.text) return { queued: 0 };

  // Ordered, and not by accident: the person the bug is about first (the reporter),
  // then anyone explicitly attached, then the developers, then admins. Someone has to
  // be in To:, and "who is most likely to act on this" is the useful answer.
  const audience = await db.query(
    `SELECT email FROM (
       SELECT u.email AS email, 1 AS rank
         FROM bugs b JOIN users u ON u.id = b.reporter_id WHERE b.id = $1
       UNION ALL
       SELECT bw.email, 2 FROM bug_watchers bw WHERE bw.bug_id = $1
       UNION ALL
       SELECT u.email, 3 FROM memberships m JOIN users u ON u.id = m.user_id
        WHERE m.project_id = $2 AND m.revoked_at IS NULL AND m.role = 'developer'
       UNION ALL
       SELECT u.email, 4 FROM memberships m JOIN users u ON u.id = m.user_id
        WHERE m.project_id = $2 AND m.revoked_at IS NULL AND m.role = 'admin'
     ) a
     WHERE email IS NOT NULL
     GROUP BY email
     ORDER BY MIN(rank), email`, [bugId, projectId]);

  const actor = String(actorEmail ?? '').trim().toLowerCase();
  const involved = [...new Set(audience.rows.map((r) => String(r.email).trim().toLowerCase()))]
    .filter(Boolean);
  // Everyone except someone whose words are the whole mail: a comment you wrote and
  // only you know about is not news to you.
  const selfOnly = involved.filter((e) => e !== actor);
  if (!selfOnly.length) return { queued: 0, reason: 'nobody else to tell' };

  const entry = {
    at: new Date().toISOString(),
    actor: actorEmail ?? null,
    text: String(event.text).slice(0, 240)
  };

  /** Who the row is addressed to, given the events it now carries.
   *
   * The window merges events from different people, so the actor filter has to be
   * applied to the whole row rather than per change: the first comment used to decide
   * the addresses, and when the reporter wrote it first, the developer's later status
   * change — the thing the reporter most needs — went to a row the reporter was not
   * on. Only when every event in the row is one person's do the others alone get it.
   */
  const addressFor = (everyone, events) => {
    const actors = new Set(events.map((e) => e.actor));
    if (actors.size !== 1) return everyone;
    const only = [...actors][0];
    return everyone.filter((e) => e !== only);
  };

  // Still inside its window: append. `send_after > now()` is also what stops the worker
  // from having claimed it, so this append cannot race a send that is already in flight.
  if (windowMs > 0) {
    const open = await db.query(
      `SELECT id, payload FROM notifications_outbox
        WHERE kind = 'bug.activity' AND subject_id = $1 AND status = 'pending'
          AND send_after > now()
        ORDER BY created_at DESC LIMIT 1`, [bugId]);
    if (open.rows.length) {
      const row = open.rows[0];
      const payload = typeof row.payload === 'string' ? JSON.parse(row.payload) : row.payload;
      const events = [...(payload.events ?? []), entry].slice(-20);
      const everyone = [...new Set([...(payload.audience ?? []), ...involved])];
      const recipients = addressFor(everyone, events);
      if (!recipients.length) return { queued: 0, appended: true, id: row.id };
      await db.query(
        `UPDATE notifications_outbox
            SET payload = $2, recipient_email = $3, cc_recipients = $4
          WHERE id = $1 AND status = 'pending'`,
        [row.id, JSON.stringify({ ...payload, audience: everyone, events }),
          recipients[0], JSON.stringify(recipients.slice(1))]);
      return { queued: 0, appended: true, id: row.id, events: events.length };
    }
  }

  const recipients = selfOnly;
  const inserted = await db.query(
    `INSERT INTO notifications_outbox
       (kind, project_id, subject_id, recipient_email, cc_recipients, dedupe_key, payload, send_after)
     VALUES ('bug.activity', $1, $2, $3, $4, $5, $6,
             now() + make_interval(secs => $7::int))
     ON CONFLICT (dedupe_key) DO NOTHING
     RETURNING id`,
    [projectId, bugId, recipients[0],
      // Always an array: the column is NOT NULL, and a bug with one reader is normal.
      JSON.stringify(recipients.slice(1)),
      `bug.activity:${bugId}:${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      JSON.stringify({ code, title: titleVi, projectName, audience: involved, events: [entry] }),
      Math.round(windowMs / 1000)]);
  if (!inserted.rows.length) return { queued: 0 };
  return { queued: 1, id: inserted.rows[0].id, recipients: recipients.length };
}

/**
 * Compose the human-facing message.
 *
 * This belongs here rather than in the mailer: what a notification says is a
 * product decision, and every transport (SMTP, an HTTP provider, the console)
 * should send the same words. The first revision passed only ids to the mailer,
 * so a real transport had a recipient and no message.
 *
 * Vietnamese first, because the recipient of a readiness notice is the tester.
 */
export function composeNotification(n, { baseUrl = null } = {}) {
  const payload = n.payload ?? {};
  // The project leads the subject: a tester on several projects sorts mail by it,
  // and a bare "BUG-7" means nothing across three boards.
  const where = payload.projectName ? `[RGM] ${payload.projectName} — ` : '[RGM] ';
  if (n.kind === 'milestone.ready') {
    const code = payload.milestoneCode ?? 'milestone';
    return {
      subject: `${where}${code} sẵn sàng kiểm thử`,
      body: [
        payload.projectName ? `Dự án: ${payload.projectName}` : null,
        `Cột mốc ${code} đã sẵn sàng để kiểm thử.`,
        '',
        'Mở ứng dụng để xem các cột mốc và gửi lỗi kèm ảnh chụp màn hình:',
        // The base URL has to arrive as an argument: the outbox row has no such
        // column, so reading `n.baseUrl` always produced the placeholder (IR-024).
        baseUrl ?? '(chưa cấu hình địa chỉ ứng dụng)',
        '',
        `-- `,
        `Thông báo: ${n.kind}`,
        `Mã: ${n.dedupe_key}`
      ].filter((line) => line !== null).join('\n')
    };
  }
  if (n.kind === 'bug.retest') {
    const code = payload.code ?? 'bug';
    return {
      subject: `${where}${code} đã sửa — chờ xác nhận`,
      body: [
        payload.projectName ? `Dự án: ${payload.projectName}` : null,
        `${code}${payload.title ? ` — ${payload.title}` : ''}`,
        '',
        'Developer đã đánh dấu lỗi này là đã sửa. Hãy kiểm tra lại trên bản dựng mới,',
        'rồi xác nhận đã sửa hoặc trả lại kèm ghi chú.',
        '',
        baseUrl ?? '(chưa cấu hình địa chỉ ứng dụng)',
        '',
        '-- ',
        `Thông báo: ${n.kind}`,
        `Mã: ${n.dedupe_key}`
      ].filter((line) => line !== null).join('\n')
    };
  }
  if (n.kind === 'bug.activity') {
    const code = payload.code ?? 'bug';
    const events = Array.isArray(payload.events) ? payload.events : [];
    return {
      subject: `${where}${code} — ${events.length} cập nhật`,
      body: [
        payload.projectName ? `Dự án: ${payload.projectName}` : null,
        `${code}${payload.title ? ` — ${payload.title}` : ''}`,
        '',
        ...events.map((e) => `- ${e.actor ?? '(không rõ)'}: ${e.text}`),
        '',
        'Xem đầy đủ trên ứng dụng:',
        baseUrl ?? '(chưa cấu hình địa chỉ ứng dụng)',
        '',
        '-- ',
        `Thông báo: ${n.kind}`,
        `Mã: ${n.dedupe_key}`
      ].filter((line) => line !== null).join('\n')
    };
  }
  if (n.kind === 'bug.question') {
    const code = payload.code ?? 'bug';
    return {
      subject: `${where}${code} — cần bạn làm rõ`,
      body: [
        payload.projectName ? `Dự án: ${payload.projectName}` : null,
        `${code}${payload.title ? ` — ${payload.title}` : ''}`,
        '',
        'Người (hoặc agent) đang xử lý lỗi này cần bạn làm rõ một điểm:',
        '',
        payload.question ?? '(không có nội dung)',
        '',
        'Trả lời bằng một bình luận ngay trên lỗi này trong ứng dụng:',
        baseUrl ?? '(chưa cấu hình địa chỉ ứng dụng)',
        '',
        '-- ',
        `Thông báo: ${n.kind}`,
        `Mã: ${n.dedupe_key}`
      ].filter((line) => line !== null).join('\n')
    };
  }
  return {
    subject: `[RGM] ${n.kind}`,
    body: JSON.stringify(payload, null, 2)
  };
}

/**
 * Drain the outbox. A send failure is recorded and retried with backoff; it never
 * reverts the milestone transition.
 */
export async function runOutbox(db, sender, { workerId, max = 50,
                                              policy = ClaimPolicy, baseUrl = null } = {}) {
  const results = [];

  for (let i = 0; i < max; i++) {
    const job = await claimOutbox(db, workerId, policy);
    if (!job) break;

    // A recipient is either a user (email read from their row) or a bare address
    // attached to the bug, so the join has to be outer.
    const r = await db.query(
      `SELECT o.*, COALESCE(u.email, o.recipient_email) AS email
         FROM notifications_outbox o
         LEFT JOIN users u ON u.id = o.recipient_id
        WHERE o.id = $1`, [job.id]);
    const n = r.rows[0];

    // Resolve Cc the same way the primary is resolved: a userId becomes the
    // user's *current* address — re-checked for membership, so a member removed
    // while delivery was backlogged drops off the list (RGM3-010) — and a bare
    // address stays as it was queued.
    const ccList = Array.isArray(n.cc_recipients) ? n.cc_recipients : [];
    const ccEmails = [];
    const ccIds = [];
    for (const entry of ccList) {
      if (typeof entry === 'string') { if (entry) ccEmails.push(entry); continue; }
      if (entry?.userId) ccIds.push({ userId: entry.userId, fallback: entry.email ?? null });
      else if (entry?.email) ccEmails.push(entry.email);
    }
    if (ccIds.length) {
      const still = await db.query(
        `SELECT m.user_id, u.email FROM active_memberships m
           JOIN users u ON u.id = m.user_id
          WHERE m.project_id = $1 AND m.user_id = ANY($2::uuid[])`,
        [n.project_id, ccIds.map((c) => c.userId)]);
      const byId = new Map(still.rows.map((row) => [String(row.user_id), row.email]));
      for (const c of ccIds) {
        const email = byId.get(String(c.userId)) ?? c.fallback;
        if (byId.has(String(c.userId)) && email) ccEmails.push(email);
      }
    }

    // Re-check at delivery time: a member removed while delivery was backlogged
    // must not be mailed. An address attached to a bug has no membership to
    // check — it was authorized when the developer added it.
    if (n.recipient_id) {
      const stillActive = await db.query(
        `SELECT 1 FROM active_memberships WHERE project_id = $1 AND user_id = $2`,
        [n.project_id, n.recipient_id]);
      if (!stillActive.rows.length) {
        await db.query(
          `UPDATE notifications_outbox SET status = 'cancelled', error = 'recipient no longer a member'
            WHERE id = $1`, [n.id]);
        results.push({ id: n.id, status: 'cancelled' });
        continue;
      }
    }

    try {
      const message = composeNotification(n, { baseUrl });
      const res = await sender.send({
        to: n.email,
        cc: ccEmails,
        kind: n.kind,
        subjectId: n.subject_id,
        // Same key as the provider idempotency key and the Message-ID.
        idempotencyKey: n.dedupe_key,
        dedupeKey: n.dedupe_key,
        payload: n.payload,
        baseUrl,
        subject: message.subject,
        body: message.body
      });
      const refused = res?.refused ?? [];
      await db.query(
        `UPDATE notifications_outbox
            SET status = 'sent', sent_at = now(), provider_message_id = $1, error = $3
          WHERE id = $2 AND claimed_by = $4`,
        [res?.messageId ?? null, n.id,
          refused.length ? `delivered without: ${refused.map((r) => r.email).join(', ')}` : null,
          workerId]);
      results.push({ id: n.id, status: 'sent', messageId: res?.messageId ?? null, refused });
    } catch (err) {
      // Release the claim with a backoff window; the lease doubles as the delay.
      await db.query(
        `UPDATE notifications_outbox
            SET status = 'pending', error = $1, claimed_by = NULL,
                lease_until = now() + make_interval(secs => $2::int)
          WHERE id = $3 AND claimed_by = $4`,
        [String(err.message).slice(0, 500), backoffSeconds(n.attempts), n.id, workerId]);
      results.push({ id: n.id, status: 'retry', error: err.message });
    }
  }

  return results;
}
