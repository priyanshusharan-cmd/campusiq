import { existsSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join, resolve } from 'node:path';
import vm from 'node:vm';
import ts from 'typescript';

const requirePackage = createRequire(import.meta.url);
const compilerOptions = { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true };

function resolveSource(base) {
  const candidates = [base, `${base}.ts`, `${base}.tsx`, join(base, 'index.ts')];
  const file = candidates.find(path => /\.tsx?$/.test(path) && existsSync(path));
  if (!file) throw new Error(`Cannot find ${base}`);
  return file;
}

/**
 * Loads app TypeScript together with everything it imports, so tests run the real modules.
 * `mocks` replaces an import by the name it is imported under, such as './storage'.
 * Every call to createLoader() starts with fresh modules, and so with empty stores.
 */
export function createLoader(mocks = {}) {
  const loaded = new Map();

  return function load(path) {
    const file = resolveSource(resolve(path));
    if (loaded.has(file)) return loaded.get(file);
    const exports = {};
    loaded.set(file, exports); // Registered first, so that circular imports resolve.

    const requireFrom = name => {
      if (name in mocks) return mocks[name];
      if (name.startsWith('@/')) return load(join('src', name.slice(2)));
      if (name.startsWith('.')) return load(join(dirname(file), name));
      return requirePackage(name);
    };
    const { outputText } = ts.transpileModule(readFileSync(file, 'utf8'), { compilerOptions });
    vm.compileFunction(outputText, ['exports', 'require'], { filename: file })(exports, requireFrom);
    return exports;
  };
}
