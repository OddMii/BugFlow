import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { expect, test } from "vitest";

const SRC = path.resolve(__dirname, "../../src");

const listFiles = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((entry) =>
    entry.isDirectory() ? listFiles(path.join(dir, entry.name)) : [path.join(dir, entry.name)],
  );

// Relative imports only: packages such as "express" are not part of the module rules.
const getRelativeImports = (source: string) =>
  [...source.matchAll(/(?:from|import)\s*\(?\s*["'](\.[^"']*)["']/g)].map((match) => match[1]);

// "modules/health/health.routes.ts" -> { area: "modules", moduleName: "health", isModuleRoot: false }
const locate = (relativePath: string) => {
  const [area, moduleName, ...rest] = relativePath.split("/");
  return { area, moduleName, isModuleRoot: area === "modules" && rest.length === 0 };
};

export const findViolations = (files: Record<string, string>) => {
  const violations: string[] = [];

  for (const [file, source] of Object.entries(files)) {
    const from = locate(file);

    for (const specifier of getRelativeImports(source)) {
      const target = path.posix.normalize(path.posix.join(path.posix.dirname(file), specifier));
      const to = locate(target);
      if (to.area !== "modules") continue;

      if (from.area !== "modules") {
        violations.push(`${file} imports from a module (${specifier}); only app.ts and index.ts may`);
      } else if (from.moduleName !== to.moduleName && !to.isModuleRoot) {
        violations.push(`${file} reaches into module "${to.moduleName}" (${specifier}); import its index.ts instead`);
      }
    }
  }
  return violations;
};

// Only these files sit above the modules and may use them.
const COMPOSITION_FILES = ["app.ts", "index.ts"];

const readSources = () =>
  Object.fromEntries(
    listFiles(SRC)
      .filter((file) => file.endsWith(".ts"))
      .map((file) => [path.relative(SRC, file).split(path.sep).join("/"), readFileSync(file, "utf8")]),
  );

test("the server code follows the module rules", () => {
  const sources = readSources();
  const checked = Object.fromEntries(Object.entries(sources).filter(([file]) => !COMPOSITION_FILES.includes(file)));

  expect(findViolations(checked)).toEqual([]);
});

test("every module has an index.ts", () => {
  const moduleNames = new Set(
    Object.keys(readSources())
      .filter((file) => file.startsWith("modules/"))
      .map((file) => file.split("/")[1]),
  );

  expect(moduleNames.size).toBeGreaterThan(0);
  for (const name of moduleNames) {
    expect(Object.keys(readSources())).toContain(`modules/${name}/index.ts`);
  }
});

test("detects shared code that imports a module", () => {
  const violations = findViolations({ "shared/http/x.ts": 'import { healthRouter } from "../../modules/health";' });

  expect(violations).toHaveLength(1);
});

test("detects a module that reaches into another module's files", () => {
  const violations = findViolations({
    "modules/incidents/incidents.service.ts": 'import { find } from "../projects/projects.service";',
  });

  expect(violations).toHaveLength(1);
});

test("allows a module to use another module's index and shared code", () => {
  const violations = findViolations({
    "modules/incidents/incidents.service.ts":
      'import { findProject } from "../projects";\nimport AppError from "../../shared/http/AppError";\nimport { z } from "zod";',
  });

  expect(violations).toEqual([]);
});
