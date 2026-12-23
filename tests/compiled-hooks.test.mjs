import assert from 'node:assert/strict';
import { execSync } from 'node:child_process';
import { createRequire } from 'node:module';
import test from 'node:test';

const require = createRequire(import.meta.url);
const { transformFileSync, traverse } = require('@babel/core');

const CALLER = { name: 'metro', bundler: 'metro', platform: 'ios', engine: 'hermes', isDev: false, supportsReactCompiler: true, supportsStaticESM: true, projectRoot: process.cwd() };
const isHook = ({ callee }) => /^use[A-Z]/.test(callee.name ?? callee.property?.name ?? '');

/** The part of a condition that always runs, such as the test of an "if". */
const ALWAYS_RUNS = { IfStatement: 'test', ConditionalExpression: 'test', LogicalExpression: 'left', WhileStatement: 'test' };

function isConditional(call) {
  const component = call.getFunctionParent();
  let inner = call;
  while (inner.parentPath && inner.parentPath !== component) {
    const outer = inner.parentPath;
    if (outer.type in ALWAYS_RUNS && inner.key !== ALWAYS_RUNS[outer.type]) return true;
    inner = outer;
  }
  return false;
}

// The compiler can move `return { ref: useRef(null) }` into an "if". React then stops the app on the second render,
// on phones as well as in the browser, while the source looks correct to the linter.
test('the compiled app calls every hook on every render', () => {
  const files = execSync("git ls-files --cached --others --exclude-standard 'src/*.ts' 'src/*.tsx'").toString().trim().split('\n');
  const problems = [];
  for (const file of files) {
    const { ast } = transformFileSync(file, { ast: true, code: false, caller: CALLER, babelrc: false, configFile: './babel.config.js' });
    traverse(ast, {
      CallExpression(path) {
        if (isHook(path.node) && isConditional(path)) problems.push(`${file}: ${path.node.callee.name ?? path.node.callee.property.name}`);
      },
    });
  }
  assert.deepEqual(problems, []);
});
