// Shared browser helpers for the PSP Registry demo UI.
const Session = {
  get() { try { return JSON.parse(sessionStorage.getItem("psp-session") || "null"); } catch (e) { return null; } },
  set(s) { try { sessionStorage.setItem("psp-session", JSON.stringify(s)); } catch (e) { /* storage blocked */ } },
  clear() { try { sessionStorage.removeItem("psp-session"); } catch (e) { /* ignore */ } },
};

async function api(path, options = {}) {
  const s = Session.get();
  const res = await fetch(path, {
    ...options,
    headers: { "Content-Type": "application/json", ...(s ? { Authorization: `Bearer ${s.token}` } : {}), ...(options.headers || {}) },
  });
  const body = await res.json().catch(() => ({}));
  if (res.status === 401 && !path.includes("/auth/")) { Session.clear(); location.href = "/login.html"; }
  return { status: res.status, ok: res.ok, body };
}

function requireSession() {
  const s = Session.get();
  if (!s) { location.href = "/login.html"; return null; }
  const who = document.getElementById("who");
  if (who) who.textContent = `${s.name} (${s.role})`;
  const out = document.getElementById("signOut");
  if (out) out.addEventListener("click", () => { Session.clear(); location.href = "/login.html"; });
  return s;
}

function esc(v) {
  return String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

const STATUS_LABEL = { SUBMITTED: "Submitted", UNDER_REVIEW: "Under review", APPROVED: "Approved", REJECTED: "Rejected" };
function badge(status) { return `<span class="badge ${status}" data-testid="status-badge">${STATUS_LABEL[status] || status}</span>`; }
function money(n) { return "$" + Number(n).toLocaleString("en-CA"); }
