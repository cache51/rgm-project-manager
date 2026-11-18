/**
 * A refused address is about that address, not the message.
 *
 * rgmdn's server answers `550 No such recipient here` for an account with no mailbox.
 * The transport used to assert every RCPT, so one dead address in the Cc aborted the
 * transaction and the person in To: got nothing — 21 question mails were lost that way.
 * A permanent (5xx) refusal now drops that recipient; a transient one still aborts so
 * the outbox can retry the whole message.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import net from 'node:net';
import { SmtpMailer } from '../src/mailer.js';

/** A tiny ESMTP server: refuses `refuse`, accepts everyone else, records the DATA. */
function fakeSmtp({ refuse = [] } = {}) {
  const received = [];
  const server = net.createServer((socket) => {
    let buffer = '';
    let inData = false;
    let data = '';
    socket.write('220 fake ESMTP\r\n');
    socket.on('data', (chunk) => {
      buffer += chunk.toString('utf8');
      let idx;
      while ((idx = buffer.indexOf('\r\n')) >= 0) {
        const line = buffer.slice(0, idx);
        buffer = buffer.slice(idx + 2);
        if (inData) {
          if (line === '.') {
            inData = false;
            received.push(data);
            data = '';
            socket.write('250 queued\r\n');
          } else {
            data += `${line}\r\n`;
          }
          continue;
        }
        const upper = line.toUpperCase();
        if (upper.startsWith('EHLO') || upper.startsWith('HELO')) {
          socket.write('250-fake\r\n250 8BITMIME\r\n');
        } else if (upper.startsWith('STARTTLS')) {
          socket.write('502 not implemented\r\n');
        } else if (upper.startsWith('MAIL FROM')) {
          socket.write('250 ok\r\n');
        } else if (upper.startsWith('RCPT TO')) {
          const email = (/<([^>]+)>/.exec(line)?.[1] ?? '').toLowerCase();
          socket.write(refuse.includes(email)
            ? '550 No such recipient here\r\n' : '250 ok\r\n');
        } else if (upper === 'DATA') {
          inData = true;
          data = '';
          socket.write('354 go\r\n');
        } else if (upper === 'QUIT') {
          socket.write('221 bye\r\n');
          socket.end();
        } else {
          socket.write('250 ok\r\n');
        }
      }
    });
  });
  return { server, received };
}

async function withServer(options, run) {
  const { server, received } = fakeSmtp(options);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  try {
    const mailer = SmtpMailer({
      host: '127.0.0.1', port: server.address().port, secure: false,
      from: 'erpsys@rgm.example', timeoutMs: 5000
    });
    await run(mailer, received);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
}

test('a 550 on one Cc still delivers to the To and the rest', async () => {
  await withServer({ refuse: ['agent@rgm.example'] }, async (mailer, received) => {
    const res = await mailer.send({
      to: 'tester@rgm.example',
      cc: ['agent@rgm.example', 'dev@rgm.example'],
      subject: 'BUG-1 đã sửa — chờ xác nhận',
      body: 'Kiểm tra lại giúp.'
    });

    assert.deepEqual(res.refused.map((r) => r.email), ['agent@rgm.example']);
    assert.match(res.refused[0].error, /550/);
    assert.equal(received.length, 1, 'one message went out');

    // The envelope carried two recipients; the header must not claim the third.
    assert.match(received[0], /To: tester@rgm\.example/);
    assert.match(received[0], /Cc: .*dev@rgm\.example/);
    assert.doesNotMatch(received[0], /agent@rgm\.example/,
      'a refused address is not listed as a recipient');
  });
});

test('nothing accepted is still a failure, not a silent success', async () => {
  await withServer({ refuse: ['a@rgm.example', 'b@rgm.example'] }, async (mailer) => {
    await assert.rejects(
      () => mailer.send({ to: 'a@rgm.example', cc: ['b@rgm.example'],
                          subject: 's', body: 'b' }),
      /every recipient was refused/);
  });
});
