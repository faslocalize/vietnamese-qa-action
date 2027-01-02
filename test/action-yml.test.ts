import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { parse } from "yaml";

// action.yml is the one file GitHub reads to recognise an action. A single unquoted ": " in a
// description broke it once and no other test noticed, so parse it for real.
const raw = readFileSync(fileURLToPath(new URL("../action.yml", import.meta.url)), "utf8");

describe("action.yml", () => {
  const doc = parse(raw) as Record<string, any>;

  it("parses as YAML with the fields GitHub requires", () => {
    expect(typeof doc.name).toBe("string");
    expect(typeof doc.description).toBe("string");
    expect(doc.inputs && typeof doc.inputs).toBe("object");
    expect(doc.runs.using).toMatch(/^node\d+$/);
    expect(typeof doc.runs.main).toBe("string");
  });

  it("gives every input a description", () => {
    for (const [key, input] of Object.entries<any>(doc.inputs)) {
      expect(typeof input.description, key).toBe("string");
      expect(input.description.length, key).toBeGreaterThan(5);
    }
  });

  it("is used in the README by a tag that works: v0.1.0 cannot be loaded by GitHub", () => {
    const readme = readFileSync(fileURLToPath(new URL("../README.md", import.meta.url)), "utf8");
    const refs = [...readme.matchAll(/uses: faslocalize\/vietnamese-qa-action@(.*)$/gm)].map((m) => m[1]!.trim());
    expect(refs.length).toBeGreaterThan(0);
    expect(new Set(refs)).toEqual(new Set(["v1"]));
  });

  it("names every input and output of action.yml in the README", () => {
    const readme = readFileSync(fileURLToPath(new URL("../README.md", import.meta.url)), "utf8");
    for (const name of [...Object.keys(doc.inputs), ...Object.keys(doc.outputs)]) expect(readme, name).toContain(`\`${name}\``);
  });

  it("sends nobody to an address of the site that has moved", () => {
    for (const file of ["../README.md", "../SECURITY.md", "../src/run.ts", "../src/report.ts", "../src/inputs.ts"]) {
      expect(readFileSync(fileURLToPath(new URL(file, import.meta.url)), "utf8"), file).not.toContain("faslocalize.com/developers");
    }
  });

  it("keeps fail-on as one whole sentence", () => {
    expect(doc.inputs["fail-on"].description).toContain("error, warning or none.");
  });
});
