const PANEL_ID = "grr-panel";
const ANCHOR = '[data-testid="reviewers-block-container"], .block.reviewer';
const TOP_PICKS = 3;

let panel = null; // survives GitLab re-renders; re-inserted, not rebuilt
let mrKey = null;
let warned = false;
let ui = {}; // per-MR view state: open row, expanded picks, unfolded requested rows
let last = null; // last loaded data, so view-state changes re-render without refetching

function currentMr() {
  const m = location.pathname.match(/^\/(.+?)\/-\/merge_requests\/(\d+)/);
  return m && { base: `/api/v4/projects/${encodeURIComponent(m[1])}/merge_requests/${m[2]}`, key: `${m[1]}!${m[2]}` };
}

async function api(path, opts = {}) {
  const headers = { "Content-Type": "application/json" };
  if (opts.method && opts.method !== "GET") {
    headers["X-CSRF-Token"] = document.querySelector('meta[name="csrf-token"]')?.content || "";
  }
  const res = await fetch(path, { credentials: "same-origin", headers, ...opts });
  if (!res.ok) throw new Error(`${opts.method || "GET"} ${path}: ${res.status}`);
  return res.json();
}

async function load(mr) {
  const [state, data, me] = await Promise.all([
    api(`${mr.base}/approval_state`),
    api(mr.base),
    api("/api/v4/user"),
  ]);
  return { rows: missingApprovals(state, data, me), reviewerIds: data.reviewers.map((u) => u.id) };
}

function el(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  return e;
}

function avatar(u) {
  const img = el("img", "grr-av");
  img.src = u.avatar_url;
  img.alt = "";
  img.title = u.name;
  return img;
}

async function refresh(mr) {
  // Stays hidden until we know a code owner is needed; a refresh keeps the old content until new data arrives.
  if (!last) panel.hidden = true;
  try {
    last = await load(mr);
  } catch (e) {
    panel.hidden = false;
    panel.replaceChildren(el("div", "grr-title", "Codeowners Finder"), el("div", "grr-muted", `Failed: ${e.message}`));
    return;
  }
  draw(mr);
}

async function add(mr, u, node) {
  node.classList.add("grr-busy");
  try {
    await api(mr.base, { method: "PUT", body: JSON.stringify({ reviewer_ids: [...last.reviewerIds, u.id] }) });
    ui.open = null;
    await refresh(mr);
  } catch (e) {
    node.classList.remove("grr-busy");
    alert(`Could not add ${u.username}: ${e.message}`);
  }
}

function draw(mr) {
  const { rows } = last;
  const open = rows.filter((r) => !r.covered);
  // Nothing needs a specific code owner: no panel at all.
  panel.hidden = rows.every((r) => r.anyone);
  if (panel.hidden) return;
  const title = el("div", "grr-title", "Codeowners Finder");
  title.append(el("span", `grr-badge ${open.length ? "grr-hot" : "grr-ok"}`, open.length ? `${open.length} open` : "all requested"));
  panel.replaceChildren(title);

  const picks = bestPicks(rows);
  if (picks.length) {
    const box = el("div", "grr-picks");
    box.append(el("div", "grr-sub", "Best picks"));
    for (const u of picks.slice(0, ui.morePicks ? picks.length : TOP_PICKS)) {
      const p = el("div", "grr-pick");
      const body = el("div", "grr-pick-body");
      body.append(el("div", "grr-name", u.name));
      const chips = el("div");
      for (const s of u.fills) chips.append(el("span", "grr-chip", s));
      body.append(chips);
      p.append(avatar(u), body, el("span", "grr-badge grr-hot", String(u.fills.length)));
      p.title = `Request ${u.name}: fills ${u.fills.join(", ")}`;
      p.addEventListener("click", () => add(mr, u, p));
      box.append(p);
    }
    if (picks.length > TOP_PICKS) {
      const more = el("button", "grr-link", ui.morePicks ? "Show fewer" : `Show ${picks.length - TOP_PICKS} more`);
      more.type = "button";
      more.addEventListener("click", () => { ui.morePicks = !ui.morePicks; draw(mr); });
      box.append(more);
    }
    panel.append(box);
  }

  for (const r of open) panel.append(...tallyRow(mr, r));
  const done = rows.filter((r) => r.covered);
  if (done.length) {
    const fold = el("button", "grr-link", `${ui.unfold ? "▾" : "▸"} ${done.length} requested or covered`);
    fold.type = "button";
    fold.addEventListener("click", () => { ui.unfold = !ui.unfold; draw(mr); });
    panel.append(fold);
    if (ui.unfold) for (const r of done) panel.append(...tallyRow(mr, r));
  }
}

function tallyRow(mr, r) {
  const row = el("div", `grr-row${r.covered ? " grr-covered" : ""}`);
  row.append(el("span", `grr-dot ${r.anyone ? "grr-any" : r.covered ? "grr-wait" : ""}`));
  row.append(el("span", "grr-nm", r.name));
  if (r.missing > 1 && !r.anyone) row.append(el("span", "grr-badge grr-hot", String(r.missing)));
  const req = el("span", "grr-req");
  for (const u of r.requested.slice(0, 3)) req.append(avatar(u));
  row.append(req);
  if (r.anyone) {
    row.append(el("span", "grr-muted", "anyone"));
    return [row];
  }
  row.append(el("span", "grr-plus", ui.open === r.name ? "−" : "+"));
  row.addEventListener("click", () => { ui.open = ui.open === r.name ? null : r.name; draw(mr); });
  if (ui.open !== r.name) return [row];

  const list = el("div", "grr-menu");
  if (!r.candidates.length) list.append(el("div", "grr-muted", "Nobody else can approve this"));
  for (const u of r.candidates) {
    const li = el("div", "grr-person");
    li.append(avatar(u), el("span", "grr-nm", u.name));
    const extra = u.fills.filter((s) => s !== r.name);
    if (extra.length) li.append(el("span", "grr-badge grr-hot", `+${extra.length}`));
    li.title = extra.length ? `Also fills ${extra.join(", ")}` : `@${u.username}`;
    li.addEventListener("click", () => add(mr, u, li));
    list.append(li);
  }
  return [row, list];
}

function ensureMounted() {
  const mr = currentMr();
  if (!mr) return;
  const anchor = document.querySelector(ANCHOR);
  if (!anchor) return;
  if (!panel) {
    panel = el("div");
    panel.id = PANEL_ID;
  }
  if (anchor.nextElementSibling !== panel) anchor.after(panel);
  if (mr.key !== mrKey) {
    mrKey = mr.key;
    ui = {};
    last = null;
    refresh(mr);
  }
}

new MutationObserver(ensureMounted).observe(document.body, { childList: true, subtree: true });
ensureMounted();
setTimeout(() => {
  if (!panel && !warned) {
    warned = true;
    console.warn("[codeowners-finder] Reviewers block not found; panel not mounted");
  }
}, 15000);
