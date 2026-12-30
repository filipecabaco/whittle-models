// The apple model's lab. Whittle runs it in a sandbox, with no network and nothing of
// yours to read. It reads one line of JSON, {code, test, request, before, token}, and says
// how it went on a line of the token and then JSON: {ok, why}, or {ok: false, needs}.
//
// Whittle gives it SWIFTC, SDKROOT (the Mac's) and, when Xcode is here, IOS_SDKROOT (the
// iPhone simulator's). It checks the code against the SDK of what it's for, with the settings
// Xcode gives a new app. A test is run on this Mac when the code is right for a Mac too;
// what's only for an iPhone can't be run here, so its test is only compiled. No window is opened.
import { spawnSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { writeFileSync } from "node:fs";
import { createInterface } from "node:readline";

const { value: line } = await createInterface({ input: process.stdin })[Symbol.asyncIterator]().next();
const { code, test, request, token } = JSON.parse(line);
const say = (said) => process.stdout.write("\n" + token + JSON.stringify(said) + "\n", () => process.exit(0));
const env = { PATH: "/usr/bin:/bin", HOME: process.cwd(), TMPDIR: process.cwd() };
const out = (p) => `${p.stdout ?? ""}${p.stderr ?? ""}`;

// As Xcode's own template for an app has it. The compiler has a sandbox of its own for macros, which
// can't start inside this one.
const always = ["-swift-version", "5", "-default-isolation", "MainActor", "-disable-sandbox", "-suppress-warnings", "-parse-as-library", "-module-cache-path", "cache"];
for (const feature of ["DisableOutwardActorInference", "GlobalActorIsolatedTypesUsability", "InferIsolatedConformances", "InferSendableFromCaptures", "MemberImportVisibility", "NonisolatedNonsendingByDefault"])
  always.push("-enable-upcoming-feature", feature);
const platforms = {
  ios: { sdk: process.env.IOS_SDKROOT, target: "arm64-apple-ios26.0-simulator" },
  mac: { sdk: process.env.SDKROOT, target: "arm64-apple-macos26.0" },
};
const swiftc = (on, ...args) =>
  spawnSync(process.env.SWIFTC, [...always, "-sdk", platforms[on].sdk, "-target", platforms[on].target, ...args], { encoding: "utf8", env, timeout: 20000, maxBuffer: 2e6 });

const imports = (name) => new RegExp(`^\\s*(?:@\\w+\\s+)*import\\s+(?:\\w+\\s+)?${name}\\b`, "m").test(code);
const asksMac = /\b(mac|macs|macos|macbook|menu ?bar|appkit)\b/i.test(request);
const asksPhone = /\b(iphone|ipad|ios|ipados|uikit)\b/i.test(request);
const forMac = asksMac || imports("AppKit") || imports("Cocoa");
const wanted = forMac ? (asksPhone ? ["ios", "mac"] : ["mac"]) : ["ios"];

// The test gets to its end, or it didn't pass.
const done = randomBytes(12).toString("hex");
writeFileSync("code.swift", test ? code.replace(/^(\s*)@main\b/gm, "$1     ") : code);
if (test)
  writeFileSync("main_test.swift", `import Foundation\nimport SwiftUI\n@main struct WhittleTest {\n  @MainActor static func main() async throws {\n${test}\n    print("\\n${done}")\n  }\n}\n`);
const files = test ? ["code.swift", "main_test.swift"] : ["code.swift"];

say(tried());

function tried() {
  // Other platforms, such as a watch, have no SDK here.
  if (imports("WatchKit") || !wanted.every((on) => platforms[on].sdk)) return { unsure: true };
  for (const on of wanted) {
    const made = swiftc(on, "-typecheck", ...files);
    if (made.error?.code === "ETIMEDOUT") return { ok: false, why: "It took too long to compile." };
    if (made.status !== 0) return uncompiled(out(made), on);
  }
  if (!test) return { ok: true };

  const built = swiftc("mac", "-Onone", "-o", "it", ...files);
  if (built.error?.code === "ETIMEDOUT") return { ok: false, why: "It took too long to compile." };
  if (built.status !== 0) return forMac ? uncompiled(out(built), "mac") : { ok: true };

  const ran = spawnSync("./it", [], { encoding: "utf8", env, timeout: 8000, maxBuffer: 2e6 });
  const said = out(ran);
  const failed = said.match(/(?:Fatal error|(?:Precondition|Assertion) failed)(?:: ([^\n]*))?/);
  if (ran.error?.code === "ETIMEDOUT") return { ok: false, why: "It never finished." };
  if (ran.status === 0 && said.includes(done)) return { ok: true };
  if (failed) return { ok: false, why: `A test failed: ${(failed[1] ?? failed[0]).slice(0, 300)}` };
  return { ok: false, why: "It stopped before it finished." };
}

function uncompiled(text, on) {
  const missing = text.match(/no such module '(\w+)'/)?.[1];
  if (missing === "UIKit" || missing === "AppKit") return { ok: false, why: `It's for ${on === "mac" ? "a Mac, which has AppKit and no UIKit" : "an iPhone, which has UIKit and no AppKit"}.` };
  if (missing) return { ok: false, needs: missing };
  const lines = code.split("\n");
  const errors = [...text.matchAll(/^(?:.*\/)?(code|main_test)\.swift:(\d+):\d+: error: (.*)$/gm)];
  if (errors.length === 0) return { unsure: true };
  const seen = new Set();
  const why = errors
    .filter(([, , , what]) => !seen.has(what) && seen.add(what))
    .slice(0, 3)
    .map(([, file, n, what]) => {
      const at = file === "code" ? lines[n - 1]?.trim().slice(0, 100) : "";
      return `${what.slice(0, 250)}.${at ? ` On line ${n}: ${at}` : file === "main_test" ? " That's where it's used as it was asked for." : ""}`;
    });
  return { ok: false, why: `It doesn't compile for ${on === "mac" ? "a Mac" : "an iPhone"}: ${why.join(" ")}` };
}
