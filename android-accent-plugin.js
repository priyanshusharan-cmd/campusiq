const { AndroidConfig, withAndroidColors, withAndroidColorsNight, withAndroidStyles } = require('expo/config-plugins');

const ACCENT = { light: '#1C66CC', dark: '#8DB8FF' };
const NAME = 'colorAccent';

/** Gives Android's own dialogs, text cursor and selection the app's blue instead of the default teal. */
module.exports = function withAndroidAccent(config) {
  const setColor = (value) => (mod) => {
    mod.modResults = AndroidConfig.Colors.assignColorValue(mod.modResults, { name: NAME, value });
    return mod;
  };
  config = withAndroidColors(config, setColor(ACCENT.light));
  config = withAndroidColorsNight(config, setColor(ACCENT.dark));
  return withAndroidStyles(config, (mod) => {
    mod.modResults = AndroidConfig.Styles.assignStylesValue(mod.modResults, {
      add: true,
      parent: AndroidConfig.Styles.getAppThemeGroup(),
      name: NAME,
      value: `@color/${NAME}`,
    });
    return mod;
  });
};
