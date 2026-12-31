import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import {
  mergeCookies,
  startIntegrationWorker,
} from "./worker-harness.mjs";

process.env.NODE_TLS_REJECT_UNAUTHORIZED = "0";

const golden = JSON.parse(
  await readFile(new URL("../fixtures/entry-aad-golden.json", import.meta.url), "utf8"),
);

/** @type {Awaited<ReturnType<typeof startIntegrationWorker>>} */
let worker;

test.before(async () => {
  worker = await startIntegrationWorker();
});

test.after(async () => {
  await worker?.stop();
});

async function drain(response) {
  await response.arrayBuffer();
  return response;
}

async function csrfSession() {
  const response = await fetch(`${worker.origin}/api/auth/csrf`);
  assert.equal(response.status, 200);
  const body = await response.json();
  return {
    token: body.csrfToken,
    cookies: mergeCookies("", response),
  };
}

async function signIn(previewKey = worker.previewKey) {
  const csrf = await csrfSession();
  const response = await fetch(`${worker.origin}/api/auth/preview-session`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      origin: worker.origin,
      "sec-fetch-site": "same-origin",
      cookie: csrf.cookies,
      "x-seedjournal-csrf": csrf.token,
    },
    body: JSON.stringify({ previewKey }),
  });
  const cookies = mergeCookies(csrf.cookies, response);
  await drain(response);
  return { response, cookies, csrf: csrf.token };
}

test("health reports the local D1 database", async () => {
  const response = await fetch(`${worker.origin}/api/health`);
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { ok: true, database: "up" });
});

test("unauthenticated journal routes stay closed", async () => {
  const bootstrap = await fetch(`${worker.origin}/api/bootstrap`);
  assert.equal(bootstrap.status, 401);
  await drain(bootstrap);
  const entries = await fetch(`${worker.origin}/api/entries`);
  assert.equal(entries.status, 401);
  await drain(entries);
});

test("preview sign-in, encrypted entry round-trip, complete, and delete", async () => {
  const denied = await signIn("wrong-preview-key-value-000");
  assert.equal(denied.response.status, 401);

  const session = await signIn();
  assert.equal(session.response.status, 200);

  const bootstrapResponse = await fetch(`${worker.origin}/api/bootstrap`, {
    headers: { cookie: session.cookies },
  });
  assert.equal(bootstrapResponse.status, 200);
  const bootstrap = await bootstrapResponse.json();
  const cookies = mergeCookies(session.cookies, bootstrapResponse);
  assert.equal(bootstrap.preview, true);
  assert.equal(typeof bootstrap.dataKey, "string");

  const accountId = bootstrap.account.id;
  const entryId = crypto.randomUUID();
  const payload = {
    version: 1,
    kind: "entry",
    title: "Integration page",
    prompt: {
      id: "moment-1",
      libraryVersion: "1",
      category: "moment",
      renderedText: "What stayed with you today?",
    },
    body: "Worker integration stores only ciphertext.",
    threads: [],
    tags: ["integration"],
    seedInsight: "",
    ritual: { conciseBodyOverride: false, conciseFollowUpOverride: false },
  };

  const envelope = await encryptEnvelope({
    dataKey: bootstrap.dataKey,
    accountId,
    entryId,
    revision: 1,
    payload,
    state: "draft",
  });

  const created = await fetch(`${worker.origin}/api/entries`, {
    method: "POST",
    headers: mutationHeaders(worker.origin, cookies, bootstrap.csrfToken),
    body: JSON.stringify(envelope),
  });
  assert.equal(created.status, 201);
  const createdBody = await created.json();
  assert.equal(createdBody.entry.ciphertext, envelope.ciphertext);

  const listed = await fetch(`${worker.origin}/api/entries`, {
    headers: { cookie: cookies },
  });
  assert.equal(listed.status, 200);
  const listBody = await listed.json();
  assert.equal(listBody.entries.some((entry) => entry.id === entryId), true);

  const fetched = await fetch(`${worker.origin}/api/entries/${entryId}`, {
    headers: { cookie: cookies },
  });
  assert.equal(fetched.status, 200);
  const fetchedBody = await fetched.json();
  const decrypted = await decryptEnvelope({
    dataKey: bootstrap.dataKey,
    accountId,
    envelope: fetchedBody.entry,
  });
  assert.equal(decrypted.body, payload.body);

  const completedEnvelope = await encryptEnvelope({
    dataKey: bootstrap.dataKey,
    accountId,
    entryId,
    revision: 2,
    payload,
    state: "complete",
    completedAt: Date.now(),
    localDay: "2026-06-15",
  });
  const completed = await fetch(`${worker.origin}/api/entries/${entryId}/complete`, {
    method: "POST",
    headers: mutationHeaders(worker.origin, cookies, bootstrap.csrfToken),
    body: JSON.stringify({
      expectedRevision: 1,
      envelope: completedEnvelope,
      completion: {
        id: crypto.randomUUID(),
        memoryForm: "leaf",
        growthUnits: 1,
        seed: 17,
      },
    }),
  });
  assert.equal(completed.status, 201);
  await drain(completed);

  const growth = await fetch(`${worker.origin}/api/growth`, {
    headers: { cookie: cookies },
  });
  assert.equal(growth.status, 200);
  const growthBody = await growth.json();
  assert.ok(growthBody.events.length >= 1);

  const deleted = await fetch(`${worker.origin}/api/entries/${entryId}`, {
    method: "DELETE",
    headers: mutationHeaders(worker.origin, cookies, bootstrap.csrfToken),
    body: JSON.stringify({ expectedRevision: 2 }),
  });
  assert.equal(deleted.status, 200);
  await drain(deleted);
});

test("golden AAD fixture remains decryptable after a D1 round-trip", async () => {
  const session = await signIn();
  assert.equal(session.response.status, 200);
  const bootstrapResponse = await fetch(`${worker.origin}/api/bootstrap`, {
    headers: { cookie: session.cookies },
  });
  const bootstrap = await bootstrapResponse.json();
  const cookies = mergeCookies(session.cookies, bootstrapResponse);

  const stored = await fetch(`${worker.origin}/api/entries`, {
    method: "POST",
    headers: mutationHeaders(worker.origin, cookies, bootstrap.csrfToken),
    body: JSON.stringify(golden.envelope),
  });
  // The golden entry id may already exist if a previous assertion stored it.
  assert.ok([201, 200, 409].includes(stored.status));
  await drain(stored);

  const fetched = await fetch(`${worker.origin}/api/entries/${golden.envelope.id}`, {
    headers: { cookie: cookies },
  });
  if (fetched.status === 404) {
    // A previous run on the shared preview account may have deleted it; store again
    // under a fresh id is not valid for the golden AAD, so re-create the same id
    // after ensuring it is gone is unnecessary. Fail loudly if the insert failed.
    assert.fail("Golden envelope was not stored in D1.");
  }
  assert.equal(fetched.status, 200);
  const body = await fetched.json();
  assert.equal(body.entry.ciphertext, golden.envelope.ciphertext);
  assert.equal(body.entry.iv, golden.envelope.iv);

  const decrypted = await decryptEnvelope({
    dataKey: golden.rawKeyBase64,
    accountId: golden.accountId,
    envelope: body.entry,
  });
  assert.deepEqual(decrypted, golden.payload);

  const removed = await fetch(`${worker.origin}/api/entries/${golden.envelope.id}`, {
    method: "DELETE",
    headers: mutationHeaders(worker.origin, cookies, bootstrap.csrfToken),
    body: JSON.stringify({ expectedRevision: golden.envelope.revision }),
  });
  await drain(removed);
});

test("logout revokes the session cookie", async () => {
  const session = await signIn();
  const bootstrapResponse = await fetch(`${worker.origin}/api/bootstrap`, {
    headers: { cookie: session.cookies },
  });
  const bootstrap = await bootstrapResponse.json();
  const cookies = mergeCookies(session.cookies, bootstrapResponse);
  const logout = await fetch(`${worker.origin}/api/auth/logout`, {
    method: "POST",
    headers: mutationHeaders(worker.origin, cookies, bootstrap.csrfToken),
    body: JSON.stringify({}),
  });
  assert.equal(logout.status, 200);
  const afterCookies = mergeCookies(cookies, logout);
  await drain(logout);
  const after = await fetch(`${worker.origin}/api/bootstrap`, {
    headers: { cookie: afterCookies },
  });
  assert.equal(after.status, 401);
  await drain(after);
});

test("preview session rate limit returns 429", async () => {
  const csrf = await csrfSession();
  const ip = "198.51.100.77";
  let last = 0;
  for (let attempt = 0; attempt < 9; attempt += 1) {
    const response = await fetch(`${worker.origin}/api/auth/preview-session`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        origin: worker.origin,
        "sec-fetch-site": "same-origin",
        cookie: csrf.cookies,
        "x-seedjournal-csrf": csrf.token,
        "cf-connecting-ip": ip,
      },
      body: JSON.stringify({ previewKey: "wrong-preview-key-value-000" }),
    });
    last = response.status;
    await drain(response);
  }
  assert.equal(last, 429);
});

function mutationHeaders(origin, cookies, csrf) {
  return {
    "content-type": "application/json",
    origin,
    "sec-fetch-site": "same-origin",
    cookie: cookies,
    "x-seedjournal-csrf": csrf,
  };
}

async function encryptEnvelope({
  dataKey,
  accountId,
  entryId,
  revision,
  payload,
  state,
  completedAt,
  localDay,
}) {
  const key = await importAesKey(dataKey);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const aad = new TextEncoder().encode(
    `SeedJournal|entry|1|${accountId}|${entryId}|${revision}`,
  );
  const ciphertext = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv, additionalData: aad, tagLength: 128 },
    key,
    new TextEncoder().encode(JSON.stringify(payload)),
  );
  return {
    id: entryId,
    state,
    envelopeVersion: 1,
    iv: Buffer.from(iv).toString("base64"),
    ciphertext: Buffer.from(ciphertext).toString("base64"),
    revision,
    clientCreatedAt: Date.now(),
    clientUpdatedAt: Date.now(),
    ...(completedAt === undefined ? {} : { completedAt }),
    ...(localDay === undefined ? {} : { localDay }),
  };
}

async function decryptEnvelope({ dataKey, accountId, envelope }) {
  const key = await importAesKey(dataKey);
  const iv = Buffer.from(envelope.iv, "base64");
  const ciphertext = Buffer.from(envelope.ciphertext, "base64");
  const aad = new TextEncoder().encode(
    `SeedJournal|entry|1|${accountId}|${envelope.id}|${envelope.revision}`,
  );
  const plaintext = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv, additionalData: aad, tagLength: 128 },
    key,
    ciphertext,
  );
  return JSON.parse(new TextDecoder().decode(plaintext));
}

async function importAesKey(base64) {
  const raw = Buffer.from(base64, "base64");
  return crypto.subtle.importKey(
    "raw",
    raw,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"],
  );
}
