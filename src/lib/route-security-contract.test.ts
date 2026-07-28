import fs from "node:fs";
import path from "node:path";
import ts from "typescript";
import { describe, expect, it } from "vitest";

const MUTATION_METHODS = new Set(["POST", "PUT", "PATCH", "DELETE"]);
const AUTHORIZATION_GUARDS = new Set([
  "requireActiveAdminViewer",
  "requireApiViewer",
  "requireCampusAdminViewer",
  "requireCampusModeratorViewer",
  "requireCampusViewer",
]);
const ORIGIN_GUARDS = new Set(["parseJsonBody", "rejectUntrustedMutation"]);
const AUTHORIZATION_EXCEPTIONS = new Map([
  ["src/app/api/demo-login/route.ts#POST", "verifyDemoStudentCredentials"],
]);

type FunctionNode =
  | ts.FunctionDeclaration
  | ts.ArrowFunction
  | ts.FunctionExpression;

type MutationHandler = {
  file: string;
  method: string;
  calls: Set<string>;
};

function listRouteFiles(directory: string): string[] {
  return fs.readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const absolutePath = path.join(directory, entry.name);
    if (entry.isDirectory()) return listRouteFiles(absolutePath);
    return entry.isFile() && entry.name === "route.ts" ? [absolutePath] : [];
  });
}

function hasExportModifier(node: ts.Node): boolean {
  return Boolean(
    ts.canHaveModifiers(node)
      && ts.getModifiers(node)?.some((modifier) => modifier.kind === ts.SyntaxKind.ExportKeyword),
  );
}

function collectDirectCalls(node: ts.Node): Set<string> {
  const calls = new Set<string>();
  const visit = (child: ts.Node) => {
    if (ts.isCallExpression(child) && ts.isIdentifier(child.expression)) {
      calls.add(child.expression.text);
    }
    ts.forEachChild(child, visit);
  };
  ts.forEachChild(node, visit);
  return calls;
}

function parseMutationHandlers(absolutePath: string, root: string): MutationHandler[] {
  const source = ts.createSourceFile(
    absolutePath,
    fs.readFileSync(absolutePath, "utf8"),
    ts.ScriptTarget.Latest,
    true,
    ts.ScriptKind.TS,
  );
  const functions = new Map<string, FunctionNode>();
  const exportedMethods: string[] = [];

  for (const statement of source.statements) {
    if (ts.isFunctionDeclaration(statement) && statement.name) {
      functions.set(statement.name.text, statement);
      if (hasExportModifier(statement) && MUTATION_METHODS.has(statement.name.text)) {
        exportedMethods.push(statement.name.text);
      }
      continue;
    }

    if (!ts.isVariableStatement(statement)) continue;
    const exported = hasExportModifier(statement);
    for (const declaration of statement.declarationList.declarations) {
      if (
        !ts.isIdentifier(declaration.name)
        || !declaration.initializer
        || (!ts.isArrowFunction(declaration.initializer)
          && !ts.isFunctionExpression(declaration.initializer))
      ) {
        continue;
      }
      functions.set(declaration.name.text, declaration.initializer);
      if (exported && MUTATION_METHODS.has(declaration.name.text)) {
        exportedMethods.push(declaration.name.text);
      }
    }
  }

  const directCalls = new Map(
    [...functions].map(([name, node]) => [name, collectDirectCalls(node)]),
  );
  const collectReachableCalls = (entrypoint: string) => {
    const calls = new Set<string>();
    const visited = new Set<string>();
    const visit = (functionName: string) => {
      if (visited.has(functionName)) return;
      visited.add(functionName);
      for (const calledName of directCalls.get(functionName) ?? []) {
        calls.add(calledName);
        if (functions.has(calledName)) visit(calledName);
      }
    };
    visit(entrypoint);
    return calls;
  };

  const relativePath = path.relative(root, absolutePath).replaceAll(path.sep, "/");
  return exportedMethods.map((method) => ({
    file: relativePath,
    method,
    calls: collectReachableCalls(method),
  }));
}

function hasAnyCall(handler: MutationHandler, allowedCalls: Set<string>) {
  return [...allowedCalls].some((name) => handler.calls.has(name));
}

describe("API mutation security contract", () => {
  const root = process.cwd();
  const handlers = listRouteFiles(path.join(root, "src", "app", "api"))
    .flatMap((file) => parseMutationHandlers(file, root))
    .sort((left, right) =>
      `${left.file}#${left.method}`.localeCompare(`${right.file}#${right.method}`),
    );

  it("discovers every exported mutation handler", () => {
    expect(handlers.length).toBeGreaterThan(40);
  });

  it("requires an authenticated viewer or the explicit demo credential guard", () => {
    const failures = handlers.flatMap((handler) => {
      const key = `${handler.file}#${handler.method}`;
      const exceptionGuard = AUTHORIZATION_EXCEPTIONS.get(key);
      const authorized = exceptionGuard
        ? handler.calls.has(exceptionGuard)
        : hasAnyCall(handler, AUTHORIZATION_GUARDS);
      return authorized ? [] : [key];
    });

    expect(
      failures,
      `Yetkilendirme koruması bulunmayan mutation rotaları: ${failures.join(", ")}`,
    ).toEqual([]);
  });

  it("requires same-origin protection for every mutation handler", () => {
    const failures = handlers
      .filter((handler) => !hasAnyCall(handler, ORIGIN_GUARDS))
      .map((handler) => `${handler.file}#${handler.method}`);

    expect(
      failures,
      `Aynı-kaynak/CSRF koruması bulunmayan mutation rotaları: ${failures.join(", ")}`,
    ).toEqual([]);
  });
});
