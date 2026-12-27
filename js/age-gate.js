// ScySearch copy. Age gate for ScySearch access.
const SCYSEARCH_AGE_ENDPOINT =
  "https://bujgkxwnskdewpaxmupa.supabase.co/functions/v1/age-consent";
const SCYSEARCH_AGE_BAND_KEY = "scybud_age_band";
const SCYSEARCH_AGE_PENDING_KEY = "scysearch_age_consent_pending";

function scysearchAgeStyles() {
  if (document.getElementById("scysearchAgeStyles")) return;
  const style = document.createElement("style");
  style.id = "scysearchAgeStyles";
  style.textContent = `
    .scysearch-age-overlay{position:fixed;inset:0;z-index:9999;display:grid;place-items:center;padding:1rem;background:rgb(0 0 0 / 0.55)}
    .scysearch-age-overlay.blocked{background:#000;align-items:start;overflow-y:auto}
    .scysearch-safe{width:min(42rem,100%);margin:2rem auto;display:grid;gap:1rem}
    .scysearch-safe-card{padding:1.5rem;border-radius:var(--radius-lg,16px);background:var(--card-bg,#111);border:1px solid var(--border-primary,#333);color:var(--text-primary,#fff)}
    .scysearch-safe-card h2,.scysearch-safe-card h3{margin:0 0 var(--space-sm,8px)}
    .scysearch-safe-card p{color:var(--muted,#aaa)}
    .scysearch-safe-meta{font-size:0.85rem;color:var(--accent,#df2935)}
    .scysearch-safe-products{display:grid;gap:0.5rem;margin-top:1rem}
    .scysearch-safe-products a{display:block;padding:0.75rem 1rem;border:1px solid var(--border-primary,#333);border-radius:var(--radius-md,12px);color:inherit;text-decoration:none}
    .scysearch-safe-products a:hover{border-color:var(--accent,#df2935)}
    .scysearch-safe-products span{display:block;color:var(--muted,#aaa);font-size:0.9rem}
    .scysearch-age-card{width:min(26rem,100%);padding:1.5rem;border-radius:var(--radius-lg,16px);background:var(--card-bg,#111);border:1px solid var(--border-primary,#333);color:var(--text-primary,#fff);font:inherit}
    .scysearch-age-card h2{margin:0 0 var(--space-sm,8px)}
    .scysearch-age-card p{color:var(--muted,#aaa)}
    .scysearch-age-card input{width:100%;box-sizing:border-box;padding:0.75rem 1rem;margin-bottom:0.5rem;border:1px solid var(--border-primary,#333);border-radius:var(--radius-md,12px);background:transparent;color:inherit;font:inherit}
    .scysearch-age-options{display:grid;gap:0.5rem;margin-top:1rem}
    .scysearch-age-options button{padding:0.75rem 1rem;border:1px solid var(--border-primary,#333);border-radius:var(--radius-md,12px);background:transparent;color:inherit;font:inherit;cursor:pointer}
    .scysearch-age-options button:hover{border-color:var(--accent,#df2935)}`;
  document.head.appendChild(style);
}

export function scysearchAgeBand() {
  try {
    const saved = JSON.parse(
      localStorage.getItem(SCYSEARCH_AGE_BAND_KEY) || "null",
    );
    if (!saved || !saved.band) return null;
    const days = (Date.now() - saved.at) / 86400000;
    if (saved.band === "under_13" && days > 30) return null;
    if ((saved.band === "13_15" || saved.band === "16_17") && days > 365)
      return null;
    return saved.band;
  } catch {
    return null;
  }
}

function scysearchSaveBand(band) {
  localStorage.setItem(
    SCYSEARCH_AGE_BAND_KEY,
    JSON.stringify({ band, at: Date.now() }),
  );
}

function scysearchAskBand(purpose) {
  return new Promise((resolve) => {
    const overlay = document.createElement("div");
    overlay.className = "scysearch-age-overlay";
    scysearchAgeStyles();
    overlay.innerHTML = `
      <div class="scysearch-age-card" role="dialog" aria-modal="true" aria-label="Your age">
        <h2>How old are you?</h2>
        <p>ScySearch is not directed at children. We ask before you use it.</p>
        <div class="scysearch-age-options">
          <button type="button" data-band="under_13">Under 13</button>
          <button type="button" data-band="13_15">13 to 15</button>
          <button type="button" data-band="16_17">16 or 17</button>
          <button type="button" data-band="18_plus">18 or older</button>
        </div>
      </div>`;
    overlay.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-band]");
      if (!btn) return;
      scysearchSaveBand(btn.dataset.band);
      overlay.remove();
      resolve(btn.dataset.band);
    });
    document.body.appendChild(overlay);
  });
}

function scysearchAskGuardian(purpose) {
  return new Promise((resolve) => {
    const overlay = document.createElement("div");
    overlay.className = "scysearch-age-overlay";
    scysearchAgeStyles();
    overlay.innerHTML = `
      <div class="scysearch-age-card" role="dialog" aria-modal="true" aria-label="Parent or guardian consent">
        <h2>Parent or guardian consent</h2>
        <p>A parent or guardian must agree before you use ScySearch. Enter your email and theirs, and we will send them a confirmation link.</p>
        <input type="email" id="scysearchAgeSubjectEmail" placeholder="Your email" autocomplete="email">
        <input type="email" id="scysearchAgeGuardianEmail" placeholder="Parent or guardian email" autocomplete="email">
        <div class="scysearch-age-options">
          <button type="button" id="scysearchAgeSend">Send confirmation email</button>
          <button type="button" id="scysearchAgeCancel">Cancel</button>
        </div>
      </div>`;
    const close = (value) => {
      overlay.remove();
      resolve(value);
    };
    overlay.querySelector("#scysearchAgeSend").addEventListener("click", () => {
      close({
        subject: overlay
          .querySelector("#scysearchAgeSubjectEmail")
          .value.trim(),
        guardian: overlay
          .querySelector("#scysearchAgeGuardianEmail")
          .value.trim(),
      });
    });
    overlay
      .querySelector("#scysearchAgeCancel")
      .addEventListener("click", () => close(null));
    document.body.appendChild(overlay);
    overlay.querySelector("#scysearchAgeSubjectEmail").focus();
  });
}

async function scysearchAgePost(body) {
  try {
    const res = await fetch(SCYSEARCH_AGE_ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    return await res.json();
  } catch {
    return { error: "Network error." };
  }
}

function scysearchValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

// Only the consent id is stored, never an email.
function scysearchPending() {
  try {
    const pending = JSON.parse(
      localStorage.getItem(SCYSEARCH_AGE_PENDING_KEY) || "null",
    );
    if (!pending || !pending.id) {
      if (pending) localStorage.removeItem(SCYSEARCH_AGE_PENDING_KEY);
      return null;
    }
    const clean = pending.confirmed
      ? { id: pending.id, confirmed: true }
      : { id: pending.id };
    if (pending.email)
      localStorage.setItem(SCYSEARCH_AGE_PENDING_KEY, JSON.stringify(clean));
    return clean;
  } catch {
    return null;
  }
}

// Call before using ScySearch.
// Returns "allowed", "blocked", "waiting", "cancelled", "invalid", "same" or "failed".
export async function checkScySearchAge(purpose = "access") {
  const band = scysearchAgeBand();
  if (band === "16_17" || band === "18_plus") return "allowed";
  if (band === "under_13") return "blocked";

  const pending = scysearchPending();
  if (pending) {
    const data = await scysearchAgePost({ action: "status", id: pending.id });
    if (data.status === "confirmed") {
      localStorage.setItem(
        SCYSEARCH_AGE_PENDING_KEY,
        JSON.stringify({ id: pending.id, confirmed: true }),
      );
      return "allowed";
    }
    if (data.status === "pending") return "waiting";
    if (data.error) return "failed";
    localStorage.removeItem(SCYSEARCH_AGE_PENDING_KEY);
  }

  const askedBand = band || (await scysearchAskBand(purpose));
  if (askedBand === "under_13") return "blocked";
  if (askedBand === "16_17" || askedBand === "18_plus") return "allowed";

  const answer = await scysearchAskGuardian(purpose);
  if (!answer) return "cancelled";
  if (
    !scysearchValidEmail(answer.subject) ||
    !scysearchValidEmail(answer.guardian)
  )
    return "invalid";
  if (answer.guardian.toLowerCase() === answer.subject.toLowerCase())
    return "same";

  const data = await scysearchAgePost({
    action: "request",
    product: "scysearch",
    purpose,
    ageBand: askedBand,
    subjectEmail: answer.subject,
    guardianEmail: answer.guardian,
  });
  if (!data.id) return "failed";
  localStorage.setItem(
    SCYSEARCH_AGE_PENDING_KEY,
    JSON.stringify({ id: data.id }),
  );
  return "waiting";
}

// Whole search gate. Under 13 blocked, 13 to 15 guardian first, 16 plus open.
// Shared promise, so every script waits on the same single age ask.
let scysearchAccessPromise = null;
export function checkScySearchAccess() {
  scysearchAccessPromise ??= checkScySearchAge("access");
  return scysearchAccessPromise;
}

// Products a younger user may use with a parent or guardian, no account.
const SCYSEARCH_SAFE_PRODUCTS = [
  {
    name: "InkHue",
    note: "Handwritten notebooks on this device, no account needed",
    url: "https://inkhue.scybud.com",
  },
  {
    name: "ScyLearn",
    note: "Learn how the web and code work",
    url: "https://scylearn.scybud.com",
  },
  {
    name: "DakAt",
    note: "Dark mode for websites, settings stay in the browser",
    url: "https://dakat.scybud.com",
  },
];

// Opaque safe page so search behind it cannot be used.
export function showScySearchBlocked(result) {
  if (document.getElementById("scysearchAgeBlocked")) return;
  const overlay = document.createElement("div");
  overlay.id = "scysearchAgeBlocked";
  overlay.className = "scysearch-age-overlay blocked";
  scysearchAgeStyles();
  const waiting = result === "waiting";
  overlay.innerHTML = `
    <div class="scysearch-safe">
      <div class="scysearch-safe-card" role="dialog" aria-modal="true" aria-label="Age check">
        <h2>${result === "blocked" ? "ScySearch is not for under 13" : waiting ? "Waiting for parent or guardian" : "Parent or guardian consent needed"}</h2>
        <p>${
          result === "blocked"
            ? "ScySearch is not directed at children. You can use these Scybud products with a parent or guardian."
            : waiting
              ? "We sent a confirmation link to your parent or guardian. After they confirm, reload this page and search opens. Until then, these products are open."
              : "ScySearch can only be used under 16 with parent or guardian consent. Until then, these products are open."
        }</p>
        ${result === "blocked" ? "" : '<div class="scysearch-age-options"><button type="button" id="scysearchAgeRetry">Try again</button></div>'}
      </div>
      <div class="scysearch-safe-card">
        <h3>Scybud products for you</h3>
        <p>Use these with a parent or guardian. No account needed.</p>
        <div class="scysearch-safe-products" id="scysearchSafeProducts"></div>
      </div>
    </div>`;
  document.body.appendChild(overlay);
  overlay
    .querySelector("#scysearchAgeRetry")
    ?.addEventListener("click", () => location.reload());

  const productBox = overlay.querySelector("#scysearchSafeProducts");
  for (const product of SCYSEARCH_SAFE_PRODUCTS) {
    const link = document.createElement("a");
    link.href = product.url;
    link.textContent = product.name;
    const note = document.createElement("span");
    note.textContent = product.note;
    link.appendChild(note);
    productBox.appendChild(link);
  }
}
