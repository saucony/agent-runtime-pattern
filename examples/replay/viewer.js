// This viewer selects recorded prefixes. Only the Node runtime makes decisions.
const byId = id => document.getElementById(id);
function element(tag, text, className) {
  const el = document.createElement(tag);
  if (text !== undefined) el.textContent = text;
  if (className) el.className = className;
  return el;
}

function card(label, status, warn) {
  const box = element("article");
  const heading = element("div", undefined, "pair");
  heading.append(element("h2", label), element("span", status, warn ? "tag warn" : "tag"));
  box.append(heading);
  byId("comparison").append(box);
  return box;
}

function row(box, name, value) {
  const line = element("div", undefined, "row");
  line.append(element("span", name), element("code", value));
  box.append(line);
}

function finding(title, detail, evidence) {
  byId("finding").replaceChildren(element("strong", title), detail);
  byId("raw").textContent = JSON.stringify(evidence, null, 2);
  byId("raw").scrollTop = 0;
}

function frame(key, index) {
  const { runtime, inbox, steps } = traces[key];
  const { local, remote, ...summary } = steps[index];
  return { ...summary, runtime: runtime.slice(0, local), inbox: inbox.slice(0, remote) };
}

function deliveryCard(title, data) {
  const box = card(title, data.status, data.status !== "confirmed");
  const counts = element("dl");
  for (const [name, value] of [["Requests", data.requests], ["Pending", data.pending], ["Replies", data.effects]]) {
    const group = element("div");
    group.append(element("dt", name), element("dd", value, name === "Replies" ? "emphasis" : ""));
    counts.append(group);
  }
  box.append(counts);
  const path = list => list.map(e => e.kind).join(" → ") || "—";
  row(box, "Runtime", path(data.runtime));
  row(box, "Inbox", path(data.inbox.slice(1)));
  row(box, "Decision", data.decision);
}

function lost(index) {
  const a = frame("before", index);
  const b = frame("after", index);
  deliveryCard("A / Before the send", a);
  deliveryCard("B / After the send", b);
  const identical = JSON.stringify(a.runtime) === JSON.stringify(b.runtime);
  finding(identical ? "Identical runtime records." : "Different runtime records.", [
    "The same operator approved the same reply in two independent sandboxes.",
    "The worker exits after recording intent in A and after the inbox commits in B. It saves no receipt in either case.",
    "Both retry with key reply-42 inside the simulated 60-second retention window. Inbox A creates a reply. Inbox B recognizes the key and returns its original receipt.",
    "A recorded receipt now answers repeat requests locally. Neither inbox sees a new request."
  ][index], { before: a, after: b });
}

function late(index) {
  const chosen = frame("late", Math.min(index, 4));
  deliveryCard("Runtime / No resend", chosen);
  if (index === 5) {
    const blind = traces.blind;
    deliveryCard("Control / Blind retry", {
      ...blind, runtime: [], status: "duplicate", decision: "resend after empty lookup",
      requests: blind.inbox.filter(r => ["queued", "delivered"].includes(r.kind)).length, pending: 0
    });
    finding("Two replies for one approval.", "This separate control bypasses the runtime. The second send lands immediately, then the delayed original lands too.", { chosen, blind });
    return;
  }
  const box = card("Inbox / Observer view", "unkeyed", true);
  box.append(element("blockquote", [
    "Ready for the first request.",
    "The first request is queued. No reply is visible yet.",
    "Lookup returns nothing. The original can still arrive.",
    "The delayed reply landed. The worker has no receipt yet.",
    "The worker matched the operation and digest to a receipt."
  ][index]));
  row(box, "Receipt", chosen.receipt?.id ?? "None recorded");
  row(box, "Resend", index ? "Blocked" : "No attempt yet");
  finding("An empty lookup cannot rule out a late reply.", "Without a retained key, the worker waits for positive evidence. It may wait indefinitely.", chosen);
}

function edit(index) {
  const { original, events, revisedDigest, reason } = traces.edit;
  const approved = traces.before.runtime[0].events;
  const current = events.find(e => e.type === "previewed");
  for (const changed of [false, true]) {
    const box = card(changed ? "Edited reply" : "Reviewed reply", changed ? "blocked" : "approved", changed);
    box.append(element("blockquote", changed ? current.diff : original));
    row(box, "Preview", current.previewId);
    row(box, "Target", current.target);
    row(box, "SHA-256", changed ? revisedDigest : approved.find(e => e.type === "approved").digest);
  }
  finding("The label stayed the same.", reason + ". The altered history fails at the request, before dispatch.", { approved, rejectedHistory: events, reason });
}

const cases = {
  lost: ["Did the reply go out?", "Two workers crash on opposite sides of the same send. Compare their local records with the inbox each worker left behind.",
    ["Approval", "Crash", "Retry with key", "Repeat request"], lost],
  late: ["Would you retry an empty result?", "This inbox accepts requests without deduplication. Follow the first send, then compare a blind retry against the same delay.",
    ["Approval", "Queue", "Look up", "Deliver late", "Reconcile", "Compare retry"], late],
  edit: ["Same ID. Different reply.", "An edit keeps the preview ID and the original approval. Replay recomputes the action digest from the revised text.",
    [], edit]
};

function select(key) {
  const [title, intro, labels, render] = cases[key];
  for (const id of Object.keys(cases)) byId(id).setAttribute("aria-pressed", id === key);
  byId("headline").textContent = title;
  byId("intro").textContent = intro;
  const buttons = labels.map((label, i) => {
    const button = element("button", label);
    button.onclick = () => show(i);
    return button;
  });
  function show(index) {
    buttons.forEach((b, i) => b.setAttribute("aria-pressed", i === index));
    byId("comparison").replaceChildren();
    render(index);
  }
  byId("steps").replaceChildren(...buttons);
  show(key === "late" ? 2 : 1);
}

for (const key of Object.keys(cases)) byId(key).onclick = () => select(key);
select("lost");
