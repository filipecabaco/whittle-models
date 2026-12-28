// The swift model's lab. Whittle runs it in a sandbox, with no network and nothing of
// yours to read. It reads one line of JSON, {code, test, request, before, token}, and says
// how it went on a line of the token and then JSON: {ok, why}, or {ok: false, needs}.
//
// Whittle gives it SWIFTC and SDKROOT, from Xcode or its command line tools. It compiles the
// code in the folder it's started in, the only one it can write to, and with a test, runs that.
import { spawnSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { writeFileSync } from "node:fs";
import { createInterface } from "node:readline";

const { value: line } = await createInterface({ input: process.stdin })[Symbol.asyncIterator]().next();
const { code, test, token } = JSON.parse(line);
const say = (said) => process.stdout.write("\n" + token + JSON.stringify(said) + "\n", () => process.exit(0));
const env = { PATH: "/usr/bin:/bin", HOME: process.cwd(), TMPDIR: process.cwd() };
const out = (p) => `${p.stdout ?? ""}${p.stderr ?? ""}`;

// The compiler has a sandbox of its own for macros, which can't start inside this one.
const always = ["-swift-version", "6", "-disable-sandbox", "-suppress-warnings", "-module-cache-path", "cache", "-sdk", process.env.SDKROOT];
const swiftc = (...args) => spawnSync(process.env.SWIFTC, [...always, ...args], { encoding: "utf8", env, timeout: 25000, maxBuffer: 2e6 });

// The test gets to its end, or it didn't pass: code that ends the program early can't pass for one that works.
const done = randomBytes(12).toString("hex");
const main = /^\s*@main\b/m.test(code);
writeFileSync("code.swift", test ? code.replace(/^(\s*)@main\b/gm, "$1     ") : code);
if (test) writeFileSync("main.swift", `import Foundation\n${test}\nprint("\\n${done}")\n`);

const made = test ? swiftc("-o", "it", "code.swift", "main.swift") : swiftc("-typecheck", ...(main ? ["-parse-as-library"] : []), "code.swift");

if (made.error?.code === "ETIMEDOUT") say({ ok: false, why: "It took too long to compile." });
else if (made.status !== 0) say(uncompiled(out(made)));
else if (!test) say({ ok: true });
else {
  const ran = spawnSync("./it", [], { encoding: "utf8", env, timeout: 10000, maxBuffer: 2e6 });
  const said = out(ran);
  const failed = said.match(/(?:Fatal error|(?:Precondition|Assertion) failed)(?:: ([^\n]*))?/);
  if (ran.error?.code === "ETIMEDOUT") say({ ok: false, why: "It never finished." });
  else if (ran.status === 0 && said.includes(done)) say({ ok: true });
  else if (failed) say({ ok: false, why: `A test failed: ${(failed[1] ?? failed[0]).slice(0, 300)}` });
  else say({ ok: false, why: "It stopped before it finished." });
}

function uncompiled(text) {
  const missing = text.match(/no such module '(\w+)'/)?.[1];
  if (missing) return { ok: false, needs: missing };
  const lines = code.split("\n");
  const errors = [...text.matchAll(/^(?:.*\/)?(code|main)\.swift:(\d+):\d+: error: (.*)$/gm)];
  if (errors.length === 0) return { unsure: true };
  const seen = new Set();
  const why = errors
    .filter(([, , , what]) => !seen.has(what) && seen.add(what))
    .slice(0, 3)
    .map(([, file, n, what]) => {
      const at = file === "code" ? lines[n - 1]?.trim().slice(0, 100) : "";
      return `${what.slice(0, 250)}.${at ? ` On line ${n}: ${at}` : file === "main" ? " That's where it's used as it was asked for." : ""}`;
    });
  return { ok: false, why: "It doesn't compile: " + why.join(" ") };
}
