/**
 * Environment configuration, shared by the server and the worker so the two
 * cannot disagree about which database, bucket, mailer or translation provider
 * they are using — a disagreement that shows up as a worker quietly writing to
 * the wrong place.
 *
 * Everything has a working default for local development, and every swap is one
 * env var. Nothing here reaches into the database; it only chooses an implementation.
 */
import { FsStorage } from './storage.js';
import { S3Storage } from './storage-s3.js';
import { ConsoleMailer, SmtpMailer, HttpMailer } from './mailer.js';
import { StubProvider, DEFAULT_GLOSSARY } from './translate.js';
import { DeepLProvider, OpenAiCompatibleProvider, withRetry } from './translate-providers.js';

const bool = (value, fallback = false) => {
  if (value === undefined || value === null || value === '') return fallback;
  return /^(1|true|yes|on)$/i.test(String(value));
};

const num = (value, fallback) => {
  // An empty environment variable means "not set", not zero: `SMTP_PORT=` used to
  // read as port 0, and `TRANSLATE_ATTEMPTS=` as zero retries — which made the
  // retry loop unreachable and crashed the worker (see withRetry).
  if (value === undefined || value === null || value === '') return fallback;
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
};

/**
 * A JSON object from an environment variable, or {} when unset.
 *
 * Throws on anything else rather than passing a bad value to the provider: a
 * typo in a body knob would otherwise surface as a puzzling provider error much
 * later, on every translation.
 */
const jsonObject = (value, name) => {
  if (value === undefined || value === null || value === '') return {};
  let parsed;
  try {
    parsed = JSON.parse(value);
  } catch (err) {
    throw new Error(`${name} must be a JSON object: ${err.message}`);
  }
  if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error(`${name} must be a JSON object, got ${Array.isArray(parsed) ? 'an array' : typeof parsed}`);
  }
  return parsed;
};

export function chooseStorage(env = process.env) {
  // Every backend issues the same app-local HMAC capability. The default is
  // public knowledge, so production must provide an actual secret even when the
  // bytes ultimately live in S3.
  const secret = (() => {
    if (env.STORAGE_SECRET) return env.STORAGE_SECRET;
    if (env.NODE_ENV === 'production') {
      throw new Error('STORAGE_SECRET must be set when NODE_ENV=production; '
        + 'the built-in development secret is public and would let anyone '
        + 'forge upload capabilities');
    }
    return 'dev-secret-change-me';
  })();

  if (env.S3_BUCKET) {
    return new S3Storage({
      endpoint: env.S3_ENDPOINT,
      bucket: env.S3_BUCKET,
      region: env.S3_REGION ?? 'us-east-1',
      accessKeyId: env.S3_ACCESS_KEY_ID,
      secretAccessKey: env.S3_SECRET_ACCESS_KEY,
      secret,
      // MinIO and most self-hosted gateways need path-style addressing;
      // AWS itself prefers virtual-host style.
      forcePathStyle: bool(env.S3_FORCE_PATH_STYLE, true)
    });
  }
  return new FsStorage({
    root: env.STORAGE_DIR ?? './.rgm/storage',
    secret
  });
}

export function chooseMailer(env = process.env) {
  if (env.EMAIL_API_ENDPOINT) {
    return HttpMailer({
      endpoint: env.EMAIL_API_ENDPOINT,
      apiKey: env.EMAIL_API_KEY,
      from: env.MAIL_FROM ?? 'no-reply@rgm.local'
    });
  }
  if (env.SMTP_HOST) {
    return SmtpMailer({
      host: env.SMTP_HOST,
      port: num(env.SMTP_PORT, 587),
      secure: bool(env.SMTP_SECURE, num(env.SMTP_PORT, 587) === 465),
      user: env.SMTP_USER,
      pass: env.SMTP_PASS,
      from: env.MAIL_FROM ?? 'no-reply@rgm.local',
      // Authenticated SMTP must not silently fall back to plaintext, so the
      // default is on as soon as a username is configured; an explicit setting
      // wins either way.
      //
      // Both spellings are read because README documented `REQUIRE_TLS` while this
      // loader read `SMTP_REQUIRE_TLS`, so following the docs left TLS unrequired
      // and let credentials and sign-in mail go over plaintext (RGM4-005).
      requireTls: bool(env.SMTP_REQUIRE_TLS ?? env.REQUIRE_TLS, Boolean(env.SMTP_USER))
    });
  }
  return ConsoleMailer();
}

export function chooseTranslationProvider(env = process.env) {
  const which = (env.TRANSLATE_PROVIDER ?? (env.TRANSLATE_API_KEY ? 'openai' : 'stub')).toLowerCase();

  if (which === 'deepl') {
    return withRetry(DeepLProvider({
      endpoint: env.DEEPL_ENDPOINT ?? 'https://api-free.deepl.com/v2/translate',
      apiKey: env.DEEPL_API_KEY ?? env.TRANSLATE_API_KEY,
      glossaryIds: {
        zh: env.DEEPL_GLOSSARY_ZH,
        en: env.DEEPL_GLOSSARY_EN
      }
    }), { attempts: num(env.TRANSLATE_ATTEMPTS, 3) });
  }

  if (which === 'openai') {
    return withRetry(OpenAiCompatibleProvider({
      baseUrl: env.TRANSLATE_BASE_URL ?? env.TRANSLATE_API_URL ?? 'https://api.openai.com',
      apiKey: env.TRANSLATE_API_KEY ?? env.OPENAI_API_KEY,
      model: env.TRANSLATE_MODEL ?? 'gpt-4o-mini',
      // For a local server whose model thinks before it answers: thinking is what
      // makes a request run for minutes, and the app needs only the translation.
      extraBody: jsonObject(env.TRANSLATE_EXTRA_BODY, 'TRANSLATE_EXTRA_BODY'),
      timeoutMs: num(env.TRANSLATE_TIMEOUT_MS, 120000)
    }), { attempts: num(env.TRANSLATE_ATTEMPTS, 3) });
  }

  // The stub is deliberately loud about being a stub.
  return StubProvider('stub');
}

/**
 * Build the `deliver` function the auth routes need.
 *
 * The auth routes hand over `{ to, token, kind }`; only this adapter knows what a
 * sign-in or invitation message looks like. Keeping it here means the API does
 * not gain a dependency on any particular transport.
 */
export function makeDeliver(mailer, publicUrl) {
  // Normalised here rather than trusting the caller: this function is public and
  // a trailing slash would otherwise emit "https://host//login".
  const base = String(publicUrl ?? '').replace(/\/+$/, '');

  return async ({ to, token, kind }) => {
    const encoded = encodeURIComponent(token);
    // The secret lives in the fragment, which browsers never send to the server
    // and proxies therefore never log. A query string reaches access logs,
    // Referer headers and browser history (IR-018).
    const link = kind === 'invite'
      ? `${base}/login#invite=${encoded}`
      : `${base}/login#token=${encoded}`;

    const subject = kind === 'invite'
      ? '[RGM] Lời mời tham gia dự án'
      : '[RGM] Liên kết đăng nhập';

    const body = kind === 'invite'
      ? [
        'Bạn được mời tham gia một dự án trên RGM Project Manager.',
        '',
        'Mở liên kết này để tham gia, sau đó đăng nhập bằng địa chỉ email của bạn:',
        link,
        '',
        'Liên kết hết hạn sau 72 giờ.'
      ].join('\n')
      : [
        'Nhấn vào liên kết để đăng nhập:',
        link,
        '',
        'Liên kết chỉ dùng được một lần và hết hạn sau 15 phút.',
        'Nếu bạn không yêu cầu liên kết này, hãy bỏ qua email.'
      ].join('\n');

    await mailer.send({ to, subject, body });
  };
}

export function loadConfig(env = process.env) {
  const publicUrl = (env.PUBLIC_URL ?? `http://127.0.0.1:${env.PORT ?? 3000}`).replace(/\/+$/, '');
  const mailer = chooseMailer(env);

  return {
    port: num(env.PORT, 3000),
    host: env.HOST ?? '127.0.0.1',
    publicUrl,
    // In production a non-Secure session cookie is sent over plaintext, so the
    // default has to follow NODE_ENV rather than being off unless asked for
    // (IR-012).
    secureCookies: bool(env.SECURE_COOKIES, env.NODE_ENV === 'production'),
    // Migrating on every boot means N replicas race the same migration. On by
    // default for local runs; production turns it off so one init job owns the
    // schema (IR-014).
    migrateOnStart: env.MIGRATE_ON_START !== 'false',
    // A connection string selects node-postgres; PGLITE_DIR selects the embedded
    // database. createDb resolves the same way.
    databaseUrl: env.DATABASE_URL ?? null,
    dataDir: env.PGLITE_DIR ?? null,
    storage: chooseStorage(env),
    mailer,
    deliver: makeDeliver(mailer, publicUrl),
    translationProvider: chooseTranslationProvider(env),
    glossary: DEFAULT_GLOSSARY,
    // Who drains the queue. The embedded database takes a single process, so a
    // separate worker cannot share it: without this the queue never drains locally
    // and tester notes are never translated. A real Postgres keeps its own worker
    // process; RGM_INLINE_WORKER overrides either way.
    inlineWorker: bool(env.RGM_INLINE_WORKER, !env.DATABASE_URL),
    // A coding agent that can be granted work should be able to see new work:
    // when set, every project created gets this account as a developer
    // (membership row + timeline event, in the creation transaction). Unset
    // means no auto-add — the default, because it is a standing grant.
    // Stored lower-case for the same reason the users table enforces it: the
    // match at creation time is an exact email lookup.
    agentEmail: env.RGM_AGENT_EMAIL ? String(env.RGM_AGENT_EMAIL).trim().toLowerCase() : null,
    // How long a bug's activity digest waits before it is sent, so a burst of comments
    // and status moves becomes one mail instead of ten. 0 sends each change on its own.
    // Blank is unset, not zero: docker-compose passes the variable through even when
    // the .env does not set it, and Number('') is 0 — which would quietly turn the
    // digest off in the one deployment that has the volume to need it.
    activityWindowMs: (() => {
      const raw = env.RGM_ACTIVITY_WINDOW_MS;
      const n = raw === undefined || String(raw).trim() === '' ? NaN : Number(raw);
      return Number.isFinite(n) && n >= 0 ? n : 600000;
    })(),
    // Surfaced so a startup log can state what was chosen, rather than leaving
    // "which mailer is this using?" to be discovered in production.
    describe() {
      return {
        database: env.DATABASE_URL ? 'postgres (DATABASE_URL)' : `pglite (${env.PGLITE_DIR ?? 'in-memory'})`,
        storage: env.S3_BUCKET ? `s3 (${env.S3_BUCKET})` : `filesystem (${env.STORAGE_DIR ?? './.rgm/storage'})`,
        mailer: mailer.name,
        translation: this.translationProvider.name,
        publicUrl,
        secureCookies: this.secureCookies,
        queue: this.inlineWorker ? 'in the server process' : 'a separate worker (npm run worker)'
      };
    }
  };
}
