// Pure logic, shared with node checks.
const BOT = /^project_\d+_bot_/;
// A rule nearly everyone can approve ("All can approve") gets met by whoever approves anything else.
const ANYONE = 60;

function missingApprovals(state, mr, me) {
  const reviewerIds = new Set(mr.reviewers.map((u) => u.id));
  const rows = new Map();
  for (const r of state.rules) {
    if (r.approved || r.rule_type === "any_approver" || !r.eligible_approvers.length) continue;
    const key = r.rule_type === "code_owner" && r.section ? r.section : r.name;
    const row = rows.get(key) || { name: key, missing: 0, anyone: false, requested: new Map(), candidates: new Map() };
    row.missing = Math.max(row.missing, r.approvals_required - (r.approved_by || []).length, 1);
    row.anyone ||= r.eligible_approvers.length >= ANYONE;
    const approvedIds = new Set((r.approved_by || []).map((u) => u.id));
    for (const u of r.eligible_approvers) {
      if (reviewerIds.has(u.id)) {
        if (!approvedIds.has(u.id)) row.requested.set(u.id, u);
        continue;
      }
      if (u.id === mr.author.id || u.id === me.id || approvedIds.has(u.id) || BOT.test(u.username)) continue;
      row.candidates.set(u.id, u);
    }
    rows.set(key, row);
  }
  const list = [...rows.values()].map((r) => ({
    name: r.name,
    missing: r.missing,
    anyone: r.anyone,
    requested: [...r.requested.values()],
    candidates: [...r.candidates.values()],
    covered: r.anyone || r.requested.size >= r.missing,
  }));
  const open = list.filter((r) => !r.covered);
  const fills = new Map(); // user id -> open sections they can fill
  for (const r of open) for (const u of r.candidates) fills.set(u.id, [...(fills.get(u.id) || []), r.name]);
  for (const r of list) {
    r.candidates = r.candidates
      .map((u) => ({ ...u, fills: fills.get(u.id) || [] }))
      .sort((a, b) => b.fills.length - a.fills.length || a.name.localeCompare(b.name));
  }
  // Open sections with the fewest people first; requested ones after; "anyone" last.
  const rank = (r) => (r.anyone ? 2 : r.covered ? 1 : 0);
  list.sort((a, b) => rank(a) - rank(b) || a.candidates.length - b.candidates.length || a.name.localeCompare(b.name));
  return list;
}

// People who can fill two or more open sections, most first.
function bestPicks(rows, limit = 10) {
  const seen = new Map();
  for (const r of rows) if (!r.covered) for (const u of r.candidates) if (u.fills.length >= 2) seen.set(u.id, u);
  return [...seen.values()]
    .sort((a, b) => b.fills.length - a.fills.length || a.name.localeCompare(b.name))
    .slice(0, limit);
}

if (typeof module !== "undefined") module.exports = { missingApprovals, bestPicks };
