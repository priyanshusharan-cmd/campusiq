import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';
import { createLoader } from './support/loadTs.mjs';

const load = createLoader();
const { darkColors, lightColors } = load('src/theme/colors.ts');

class Element {
  constructor(tag) {
    Object.assign(this, { tag, style: { cssText: '' }, children: [], listeners: {}, attributes: {}, isOpen: false });
  }
  append(...items) { this.children.push(...items); }
  setAttribute(name, value) { this.attributes[name] = value; }
  addEventListener(name, listener) { this.listeners[name] = listener; }
  showModal() { this.isOpen = true; }
  close() { this.isOpen = false; }
  remove() {}
  focus() { this.focused = true; }
  find(tag) { return this.children.flatMap((child) => [...(child.tag === tag ? [child] : []), ...child.find(tag)]); }
}

function openDialog(show, { theme = 'light', systemDark = false } = {}) {
  const body = new Element('body');
  const exports = {};
  const source = ts.transpileModule(readFileSync('src/platform/alert.web.ts', 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
  vm.runInNewContext(source, {
    exports,
    HTMLElement: Element,
    window: { matchMedia: () => ({ matches: systemDark }) },
    document: { activeElement: null, body, createElement: (tag) => new Element(tag) },
    require: (name) => (name === '@/stores/useSettingsStore' ? { useSettingsStore: { getState: () => ({ theme, accentColor: '#7C5CFC' }) } } : load(name.replace('@/', 'src/') + '.ts')),
  });
  show(exports.Alert);
  const dialog = body.children.at(-1);
  return { dialog, press: (label) => dialog.find('button').find((button) => button.textContent === label).onclick(), escape: () => dialog.listeners.cancel({ preventDefault() {} }) };
}

test('every action of a dialog is offered and runs after the dialog closes', () => {
  const calls = [];
  const { dialog, press } = openDialog((Alert) => Alert.alert('Mark day', 'Choose', ['Present', 'Absent', 'Holiday', 'Exam'].map((text) => ({ text, onPress: () => calls.push([text, dialog.isOpen]) }))));
  assert.equal(dialog.find('button').length, 4);
  press('Exam');
  assert.deepEqual(calls, [['Exam', false]]);
});

test('Escape cancels and never confirms something destructive', () => {
  const calls = [];
  const ask = (buttons, options) => openDialog((Alert) => Alert.alert('Delete?', '', buttons, options));
  ask([{ text: 'Cancel', style: 'cancel', onPress: () => calls.push('cancel') }, { text: 'Delete', style: 'destructive', onPress: () => calls.push('delete') }]).escape();
  assert.deepEqual(calls, ['cancel']);
  const stuck = ask([{ text: 'Keep' }, { text: 'Delete', style: 'destructive', onPress: () => calls.push('delete') }]);
  stuck.escape();
  assert.equal(stuck.dialog.isOpen, true);
  assert.deepEqual(calls, ['cancel']);
});

test('a prompt passes on what was typed', () => {
  let answer;
  const { dialog, press } = openDialog((Alert) => Alert.prompt('Target', '', (text) => { answer = text; }, undefined, '85'));
  dialog.find('input')[0].value = '80';
  press('OK');
  assert.equal(answer, '80');
});

test('dialogs follow the chosen theme, or the device when it decides', () => {
  const background = (options) => openDialog((Alert) => Alert.alert('Hi'), options).dialog.style.cssText;
  assert.ok(background({ theme: 'light', systemDark: true }).includes(lightColors.surface));
  assert.ok(background({ theme: 'dark' }).includes(darkColors.surface));
  assert.ok(background({ theme: 'system', systemDark: true }).includes(darkColors.surface));
});
