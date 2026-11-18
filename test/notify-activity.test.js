/**
 * A bug that moves tells the people involved.
 *
 * Comments and status changes used to mail nobody: the board only mailed a question,
 * a hand-back for verification, and a milestone opening. So "vẫn còn lỗi" on a bug
 * reached no one unless somebody happened to open the page.
 *
 * Two decisions are what these tests pin down:
 *  - the actor is never mailed their own change, and everyone else involved is;
 *  - a burst becomes ONE mail: the first change opens a row that waits out a window,
 *    later changes append to it, and the worker cannot send it early.
 *
 * And the hand-back notice now reaches the tester it was assigned to, not only the
 * person who filed the bug.
 */
import { describe, test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { makeProjectWorld, makeMilestone, fileBug } from './helpers.js';
import { runOutbox, RecordingSender } from '../src/notify.js';

const asArray = (v) => (typeof v === 'string' ? JSON.parse(v) : (v ?? []));

describe('a bug that moves tells the people involved', () => {
  let w, ms;

  before(async () => {
    w = await makeProjectWorld();
    // A bug is filed against a milestone, so every test needs one.
    ms = await makeMilestone(w.adminClient, w.project.id, 'M-1', 'First');
    // Any readiness notice from setup is not this feature's mail.
    await runOutbox(w.db, RecordingSender(), { workerId: randomUUID() });
  });
  after(async () => { await w.close(); });

  const rowsFor = async (bugId) => (await w.db.query(
    `SELECT id, subject_id, recipient_email, cc_recipients, payload, status, send_after
       FROM notifications_outbox
      WHERE kind = 'bug.activity' AND subject_id = $1
      ORDER BY created_at`, [bugId])).rows;

  const ccEmails = (row) => asArray(row.cc_recipients)
    .map((e) => (typeof e === 'string' ? e : e.email));

  test('a comment mails the other side — and not the person who wrote it', async () => {
    const bug = await fileBug(w.testerClient, w.project.id, { milestoneId: ms });
    const res = await w.testerClient.post(`/api/bugs/${bug.id}/comments`,
      { note: 'Cột số lượng sai' });
    assert.equal(res.status, 201, res.text);

    const rows = await rowsFor(bug.id);
    assert.equal(rows.length, 1, 'one digest for the bug');
    assert.equal(rows[0].recipient_email, 'dev@rgm.example',
      'the developer is the primary recipient');
    assert.ok(ccEmails(rows[0]).includes('admin@rgm.example'),
      'the project admin is copied');
    assert.ok(![rows[0].recipient_email, ...ccEmails(rows[0])].includes('tester@rgm.example'),
      'the tester is not mailed the comment they just wrote');

    const payload = asArray(rows[0].payload);
    assert.equal(payload.events.length, 1);
    assert.match(payload.events[0].text, /^bình luận: Cột số lượng sai/);
    assert.equal(payload.events[0].actor, 'tester@rgm.example');
  });

  test('a second comment inside the window joins the same mail', async () => {
    const bug = await fileBug(w.testerClient, w.project.id, { milestoneId: ms });
    await w.testerClient.post(`/api/bugs/${bug.id}/comments`, { note: 'Ghi chú một' });
    const first = (await rowsFor(bug.id))[0];

    const res = await w.testerClient.post(`/api/bugs/${bug.id}/comments`,
      { note: 'Ghi chú hai' });
    assert.equal(res.status, 201, res.text);

    const rows = await rowsFor(bug.id);
    assert.equal(rows.length, 1, 'one mail per bug per window, not one per comment');
    assert.equal(rows[0].id, first.id, 'the same row was appended to');
    assert.deepEqual(asArray(rows[0].payload).events.map((e) => e.text),
      ['bình luận: Ghi chú một', 'bình luận: Ghi chú hai']);
  });

  test('the digest waits for its window, then goes out as one message', async () => {
    const bug = await fileBug(w.testerClient, w.project.id, { milestoneId: ms });
    await w.testerClient.post(`/api/bugs/${bug.id}/comments`, { note: 'Thiếu 3 thùng' });
    await w.testerClient.post(`/api/bugs/${bug.id}/comments`, { note: 'Và sai mã hàng' });
    const row = (await rowsFor(bug.id))[0];

    const sender = RecordingSender();
    await runOutbox(w.db, sender, { workerId: randomUUID() });
    assert.equal(sender.sent.filter((m) => m.kind === 'bug.activity').length, 0,
      'a digest inside its window is not claimable');

    await w.db.query(
      `UPDATE notifications_outbox SET send_after = now() - interval '1 second' WHERE id = $1`,
      [row.id]);
    await runOutbox(w.db, sender, { workerId: randomUUID() });

    const sent = sender.sent.filter((m) => m.kind === 'bug.activity');
    assert.equal(sent.length, 1, 'one message, two changes');
    assert.match(sent[0].subject, /— 2 cập nhật/);
    assert.match(sent[0].body, /Thiếu 3 thùng/);
    assert.match(sent[0].body, /Và sai mã hàng/);
  });

  test('a window that mixes people reaches all of them — including the reporter', async () => {
    // The reporter writes first, the developer moves the bug inside the same window.
    // The first version decided the addresses from the first change, so the developer's
    // move went to a row the reporter was not on — the one thing they needed.
    const bug = await fileBug(w.testerClient, w.project.id, { milestoneId: ms });
    await w.testerClient.post(`/api/bugs/${bug.id}/comments`, { note: 'Bị lỗi khi lưu' });
    await w.devClient.post(`/api/bugs/${bug.id}/status`, { action: 'start_fixing' });

    const rows = await rowsFor(bug.id);
    assert.equal(rows.length, 1, 'still one mail');
    const payload = asArray(rows[0].payload);
    assert.equal(payload.events.length, 2);
    assert.equal(rows[0].recipient_email, 'tester@rgm.example',
      'the reporter hears the developer move it');
    assert.ok(ccEmails(rows[0]).includes('dev@rgm.example'));
  });

  test('a status change mails the tester when a developer moves the bug', async () => {
    const bug = await fileBug(w.testerClient, w.project.id, { milestoneId: ms });
    const res = await w.devClient.post(`/api/bugs/${bug.id}/status`,
      { action: 'start_fixing' });
    assert.equal(res.status, 200, res.text);

    const rows = await rowsFor(bug.id);
    assert.equal(rows.length, 1);
    assert.equal(rows[0].recipient_email, 'tester@rgm.example',
      'the developer made the change, so the reporter hears it');
    assert.match(asArray(rows[0].payload).events[0].text, /trạng thái: new → fixing/);
  });

  test('a hand-back for verification reaches the tester it was assigned to', async () => {
    const token = await w.invite({ projectId: w.project.id, email: 'tester2@rgm.example',
                                   role: 'tester', createdBy: w.admin.userId });
    await w.redeem(token);
    const { rows: [t2] } = await w.db.query(
      `SELECT id FROM users WHERE email = 'tester2@rgm.example'`);

    const bug = await fileBug(w.testerClient, w.project.id, { milestoneId: ms });
    await w.devClient.post(`/api/bugs/${bug.id}/status`, { action: 'start_fixing' });
    const fix = await w.devClient.post(`/api/bugs/${bug.id}/status`,
      { action: 'request_retest', assigneeId: t2.id });
    assert.equal(fix.status, 200, fix.text);

    const row = (await w.db.query(
      `SELECT recipient_id, recipient_email, cc_recipients FROM notifications_outbox
        WHERE kind = 'bug.retest' AND subject_id = $1`, [bug.id])).rows[0];
    const { rows: [t1] } = await w.db.query(
      `SELECT id FROM users WHERE email = 'tester@rgm.example'`);
    assert.equal(row.recipient_id, t1.id, 'the filer stays primary');
    assert.ok(ccEmails(row).includes('tester2@rgm.example'),
      'and the assigned tester is told, not merely recorded on the bug');
  });
});
