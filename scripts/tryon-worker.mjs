import process from "node:process";

const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!SUPABASE_URL) throw new Error("Missing env: SUPABASE_URL");
if (!SUPABASE_SERVICE_ROLE_KEY) throw new Error("Missing env: SUPABASE_SERVICE_ROLE_KEY");

const POLL_MS = Number(process.env.TRYON_POLL_MS ?? "1500");
const BATCH_SIZE = Math.max(1, Math.min(20, Number(process.env.TRYON_BATCH_SIZE ?? "5")));
const WORK_MS_MIN = Number(process.env.TRYON_WORK_MS_MIN ?? "2500");
const WORK_MS_MAX = Number(process.env.TRYON_WORK_MS_MAX ?? "6000");

function nowIso() {
  return new Date().toISOString();
}

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

function headersJson() {
  return {
    apikey: SUPABASE_SERVICE_ROLE_KEY,
    Authorization: `Bearer ${SUPABASE_SERVICE_ROLE_KEY}`,
    "Content-Type": "application/json",
  };
}

async function supabase(path, init) {
  const res = await fetch(`${SUPABASE_URL}${path}`, {
    ...init,
    headers: {
      ...headersJson(),
      ...(init?.headers ?? {}),
    },
  });

  if (!res.ok) {
    const txt = await res.text().catch(() => "");
    throw new Error(txt || `Request failed: ${path}`);
  }

  const contentType = res.headers.get("content-type") ?? "";
  if (contentType.includes("application/json")) return await res.json();
  return await res.text();
}

async function fetchPending() {
  const q = new URLSearchParams({
    select: "*",
    status: "eq.pending",
    order: "created_at.asc",
    limit: String(BATCH_SIZE),
  });
  return await supabase(`/rest/v1/try_on_history?${q.toString()}`, { method: "GET" });
}

async function claimJob(id) {
  const q = new URLSearchParams({ id: `eq.${id}`, status: "eq.pending" });
  const body = {
    status: "running",
    started_at: nowIso(),
    error_message: null,
  };
  const rows = await supabase(`/rest/v1/try_on_history?${q.toString()}`, {
    method: "PATCH",
    headers: { Prefer: "return=representation" },
    body: JSON.stringify(body),
  });

  return Array.isArray(rows) && rows[0] ? rows[0] : null;
}

async function finishJobDone(row) {
  const q = new URLSearchParams({ id: `eq.${row.id}` });
  const body = {
    status: "done",
    finished_at: nowIso(),
    result_image_url: row.item_image_url,
    result_data: { ...(row.result_data ?? {}), status: "done", engine: "placeholder", version: 1 },
  };
  await supabase(`/rest/v1/try_on_history?${q.toString()}`, {
    method: "PATCH",
    headers: { Prefer: "return=representation" },
    body: JSON.stringify(body),
  });
}

async function finishJobFailed(id, message) {
  const q = new URLSearchParams({ id: `eq.${id}` });
  const body = {
    status: "failed",
    finished_at: nowIso(),
    error_message: message,
  };
  await supabase(`/rest/v1/try_on_history?${q.toString()}`, {
    method: "PATCH",
    headers: { Prefer: "return=representation" },
    body: JSON.stringify(body),
  });
}

async function processJob(claimedRow) {
  const workMs = WORK_MS_MIN + Math.floor(Math.random() * Math.max(1, WORK_MS_MAX - WORK_MS_MIN));
  await sleep(workMs);

  await finishJobDone(claimedRow);
}

async function tick() {
  const pending = await fetchPending();
  if (!Array.isArray(pending) || pending.length === 0) return;

  for (const row of pending) {
    try {
      const claimed = await claimJob(row.id);
      if (!claimed) continue;
      await processJob(claimed);
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Worker failed";
      try {
        await finishJobFailed(row.id, msg);
      } catch {
      }
    }
  }
}

async function main() {
  while (true) {
    try {
      await tick();
    } catch {
    }
    await sleep(POLL_MS);
  }
}

await main();
