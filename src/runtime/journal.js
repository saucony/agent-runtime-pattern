import { createHash } from "node:crypto";
import { closeSync, fsyncSync, openSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

function syncWrite(file, flag, bytes) {
  const fd = openSync(file, flag, 0o600);
  try {
    writeFileSync(fd, bytes);
    fsyncSync(fd);
  } finally {
    closeSync(fd);
  }
}

function encode(previous, record) {
  const hash = createHash("sha256").update(JSON.stringify([previous, record])).digest("hex");
  return { hash, line: JSON.stringify({ hash, record }) + "\n" };
}

// One writer. A torn append or stale tip costs availability. Never trim or
// silently accept a shorter history. Both files rolling back together is invisible.
export function journal(directory, name, create = false) {
  const file = join(directory, name + ".jsonl");
  const tip = join(directory, name + ".head");
  const genesis = "reply-lab/v1/" + name;
  if (create) {
    syncWrite(file, "wx", "");
    syncWrite(tip, "wx", genesis + "\n");
  }
  let head = genesis;
  const records = [];
  const bytes = readFileSync(file);
  const body = bytes.toString("utf8");
  if (!bytes.equals(Buffer.from(body)) || (body && !body.endsWith("\n"))) {
    throw new Error(`Damaged ${name} journal`);
  }
  for (const line of body.split("\n").slice(0, -1)) {
    const { record } = JSON.parse(line);
    const next = encode(head, record);
    if (line + "\n" !== next.line) throw new Error(`Broken ${name} chain`);
    records.push(record);
    head = next.hash;
  }
  if (readFileSync(tip, "utf8") !== head + "\n") throw new Error(`Stale ${name} head`);

  return {
    records,
    append(record) {
      const next = encode(head, record);
      syncWrite(file, "a", next.line);
      syncWrite(tip, "w", next.hash + "\n");
      head = next.hash;
      records.push(record);
    }
  };
}
