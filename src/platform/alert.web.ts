import type { AlertOptions } from 'react-native';
import { useSettingsStore } from '@/stores/useSettingsStore';
import { ensureReadable, readableOn } from '@/theme/colorMath';
import { darkColors, DEFAULT_ACCENT, lightColors, type ThemeColors } from '@/theme/colors';
import { fontFamily } from '@/theme/typography';

type AlertButton = { text?: string; style?: 'default' | 'cancel' | 'destructive'; onPress?: (value?: string) => void };
type DialogColors = Pick<ThemeColors, 'surface' | 'textPrimary' | 'textSecondary' | 'border' | 'primary' | 'onPrimary' | 'primarySoft' | 'onPrimarySoft' | 'dangerSoft' | 'danger' | 'scrim'>;

/** The dialog is plain DOM outside the React tree, so it looks the theme up itself. */
function getColors(): DialogColors {
  const { theme, accentColor } = useSettingsStore.getState();
  const isDark = theme === 'system' ? window.matchMedia('(prefers-color-scheme: dark)').matches : theme === 'dark';
  const colors = isDark ? darkColors : lightColors;
  if (!accentColor || accentColor === DEFAULT_ACCENT) return colors;
  const primary = ensureReadable(accentColor, colors.surface, colors.textPrimary);
  return { ...colors, primary, onPrimary: readableOn(primary) };
}

function createElement<Tag extends keyof HTMLElementTagNameMap>(tag: Tag, css: string, text = ''): HTMLElementTagNameMap[Tag] {
  const element = document.createElement(tag);
  element.style.cssText = `box-sizing:border-box;margin:0;${css}`;
  element.textContent = text;
  return element;
}

function createButton({ text = 'OK', style }: AlertButton, colors: DialogColors): HTMLButtonElement {
  const [background, color] = {
    default: [colors.primary, colors.onPrimary],
    cancel: [colors.primarySoft, colors.onPrimarySoft],
    destructive: [colors.dangerSoft, colors.danger],
  }[style ?? 'default'];
  return createElement('button', `flex:1 1 0;min-width:120px;min-height:48px;padding:8px 18px;border:0;border-radius:24px;cursor:pointer;font:17px/22px ${fontFamily.bold};background:${background};color:${color};`, text);
}

// React Native Web's Alert is a no-op. Native dialogs preserve every action,
// including multi-option menus, destructive confirmations, and prompt input.
function showDialog(title: string, message: string, buttons: AlertButton[], options?: AlertOptions, defaultValue?: string) {
  if (typeof document === 'undefined') return;
  const colors = getColors();
  const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
  const actions = buttons.length ? buttons : [{ text: 'OK' }];

  const dialog = createElement(
    'dialog',
    `margin:auto;width:min(400px,calc(100vw - 32px));max-height:85dvh;overflow:auto;border:0;border-radius:28px;padding:24px 20px 20px;background:${colors.surface};color:${colors.textPrimary};box-shadow:0 12px 40px rgba(11,24,54,.28);`,
  );
  dialog.setAttribute('aria-label', title);
  const backdrop = document.createElement('style');
  backdrop.textContent = `dialog::backdrop{background:${colors.scrim}}`;
  dialog.append(backdrop, createElement('h2', `font:23px/29px ${fontFamily.extraBold};font-weight:400;letter-spacing:-.23px;`, title));
  if (message) dialog.append(createElement('p', `margin-top:4px;white-space:pre-wrap;font:16px/23px ${fontFamily.regular};color:${colors.textSecondary};`, message));

  const input =
    defaultValue === undefined
      ? undefined
      : createElement('input', `display:block;width:100%;margin-top:16px;min-height:50px;padding:0 16px;border:1.5px solid ${colors.border};border-radius:16px;font:16px/23px ${fontFamily.regular};background:${colors.surface};color:${colors.textPrimary};`);
  if (input) {
    input.value = defaultValue ?? '';
    input.setAttribute('aria-label', title);
    dialog.append(input);
  }

  const close = () => {
    dialog.close();
    dialog.remove();
    previousFocus?.focus();
  };
  // Two answers sit side by side; longer lists read better as a column.
  const row = createElement('div', `display:flex;flex-direction:${actions.length > 2 ? 'column' : 'row'};flex-wrap:${actions.length > 2 ? 'nowrap' : 'wrap'};gap:10px;margin-top:20px;`);
  for (const action of actions) {
    const button = createButton(action, colors);
    if (actions.length > 2) button.style.flex = 'none';
    button.onclick = () => {
      const value = input?.value;
      close();
      action.onPress?.(value);
    };
    row.append(button);
  }
  dialog.append(row);

  dialog.addEventListener('cancel', (event) => {
    event.preventDefault();
    const cancel = buttons.find((button) => button.style === 'cancel');
    // A dismissal must never implicitly approve a destructive action.
    if (cancel || options?.cancelable) {
      close();
      cancel?.onPress?.();
      options?.onDismiss?.();
    } else if (buttons.length <= 1) {
      close();
      options?.onDismiss?.();
    }
  });
  document.body.append(dialog);
  dialog.showModal();
  input?.focus();
}

export const Alert = {
  alert(title: string, message = '', buttons: AlertButton[] = [], options?: AlertOptions) {
    showDialog(title, message, buttons, options);
  },
  prompt(title: string, message = '', callbackOrButtons?: ((text: string) => void) | AlertButton[], _type?: string, defaultValue = '', _keyboardType?: string) {
    const buttons: AlertButton[] =
      typeof callbackOrButtons === 'function'
        ? [{ text: 'Cancel', style: 'cancel' }, { text: 'OK', onPress: (value) => callbackOrButtons(value || '') }]
        : callbackOrButtons || [{ text: 'Cancel', style: 'cancel' }, { text: 'OK' }];
    showDialog(title, message, buttons, undefined, defaultValue);
  },
};
