const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const vm = require('node:vm');
const ts = require('typescript');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');

function load(path, dependencies) {
  const source = ts.transpileModule(readFileSync(path, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true } }).outputText;
  const exports = {};
  vm.runInNewContext(source, { exports, require(name) {
    if (name === 'react' || name === 'react/jsx-runtime') return require(name);
    if (name in dependencies) return dependencies[name];
    throw new Error(`Unexpected dependency: ${name}`);
  } });
  return exports;
}

const webLayout = load('src/platform/webLayout.ts', {});

function loadDimensions(size, settings) {
  const useSettingsStore = Object.assign(select => select(settings), { getState: () => settings });
  return load('src/platform/dimensions.web.ts', {
    'react-native': { Dimensions: { get: () => size }, useWindowDimensions: () => size },
    '@/stores/useSettingsStore': { useSettingsStore },
    './webLayout': webLayout,
  });
}

test('laptops get the full window, or a phone column when the student prefers it', () => {
  const size = { width: 1440, height: 900, scale: 2, fontScale: 1 };
  const desktop = loadDimensions(size, { webLayout: 'auto' });
  assert.equal(desktop.Dimensions.get('window').width, 1440);
  assert.equal(desktop.useWindowDimensions().width, 1440);

  const phone = loadDimensions(size, { webLayout: 'phone' });
  assert.equal(phone.Dimensions.get('window').width, 430);
  assert.equal(phone.useWindowDimensions().width, 430);
  assert.equal(phone.useWindowDimensions().height, 900);
  assert.equal(phone.useWindowDimensions().scale, 2);
});

test('phones and tablets always use their own width', () => {
  for (const mode of ['auto', 'phone']) {
    for (const width of [320, 390, 768]) {
      assert.equal(loadDimensions({ width, height: 844 }, { webLayout: mode }).useWindowDimensions().width, width);
      assert.equal(webLayout.usesDesktopLayout(width, mode), false);
    }
  }
});

test('closed drawer never mounts menu content outside the phone viewport', () => {
  let rendered = 0;
  const { Drawer } = load('src/platform/Drawer.web.tsx', {
    'react-native-drawer-layout': { Drawer: props => React.createElement('div', null, props.children, props.renderDrawerContent()) },
    './dimensions': { useWindowDimensions: () => ({ width: 390 }) },
  });
  const html = renderToStaticMarkup(React.createElement(Drawer, {
    open: false, onOpen() {}, onClose() {},
    renderDrawerContent: () => { rendered++; return 'More menu'; },
  }, 'App screen'));
  assert.equal(rendered, 0);
  assert.ok(html.includes('App screen'));
  assert.ok(!html.includes('More menu'));
});

test('opened drawer uses the same menu content inside phone-width bounds', () => {
  let drawerWidth;
  const { Drawer } = load('src/platform/Drawer.web.tsx', {
    'react-native-drawer-layout': { Drawer: props => { drawerWidth = props.drawerStyle[0].width; return React.createElement('div', null, props.renderDrawerContent()); } },
    './dimensions': { useWindowDimensions: () => ({ width: 390 }) },
  });
  const html = renderToStaticMarkup(React.createElement(Drawer, { open: true, onOpen() {}, onClose() {}, renderDrawerContent: () => 'More menu' }));
  assert.ok(html.includes('More menu'));
  assert.equal(drawerWidth, 334);
});
