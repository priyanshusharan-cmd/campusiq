import type { IconName } from '@/components/ui/Icon';

interface SubjectCategory {
  icon: IconName;
  /** Matched against the lower-case subject name. */
  names: readonly string[];
  /** Matched against the letters that start the subject code, such as "mat" in "MAT101" or "21MAT31". */
  codes?: readonly string[];
}

/** First match wins, so specific categories come before broad ones. */
const CATEGORIES: readonly SubjectCategory[] = [
  { icon: 'language', names: ['english', 'litera'], codes: ['eng'] },
  { icon: 'calculator', names: ['math', 'algebra', 'calculus', 'discrete'], codes: ['mat'] },
  { icon: 'planet', names: ['physic', 'mechanics', 'thermodynamics'], codes: ['phy'] },
  { icon: 'flask', names: ['chem', 'organic'], codes: ['che'] },
  { icon: 'leaf', names: ['bio', 'medic', 'anatomy', 'genetics', 'health'], codes: ['med'] },
  { icon: 'beaker', names: ['lab', 'practical'], codes: ['lab'] },
  { icon: 'code-slash', names: ['program', 'code', 'python', 'java', 'c++'], codes: ['cse', 'ada'] },
  { icon: 'settings', names: ['softw', 'agile'], codes: ['se'] },
  { icon: 'phone-portrait', names: ['web', 'app', 'mobile', 'frontend', 'backend'], codes: ['mad'] },
  { icon: 'server', names: ['data', 'dbms', 'sql'], codes: ['db', 'ds'] },
  { icon: 'git-network', names: ['network', 'cloud', 'distrib'] },
  { icon: 'hardware-chip', names: ['operat', 'artificial', 'machine', 'deep', 'neural', 'intelligen'], codes: ['os'] },
  { icon: 'shield-checkmark', names: ['secur', 'crypt', 'hack', 'forensic'], codes: ['sec', 'crp'] },
  { icon: 'trending-up', names: ['finan', 'econ', 'account', 'market', 'busines', 'manage'], codes: ['mgt'] },
  { icon: 'color-palette', names: ['design', 'art', 'draw', 'ui/ux', 'architect'], codes: ['des'] },
  { icon: 'bicycle', names: ['sport', 'physical', 'gym'] },
  { icon: 'extension-puzzle', names: ['electron', 'circuit', 'signal'], codes: ['ece', 'eee'] },
  { icon: 'earth', names: ['environ', 'ecolog', 'sustain'] },
  { icon: 'library', names: ['histor', 'geograph', 'politi', 'sociol', 'psychol', 'philos', 'law', 'ethic'] },
  { icon: 'school', names: ['nptel', 'mooc', 'seminar', 'project'] },
];

/** Suggests an icon from a subject's name and code. */
export function getSubjectIcon(name: string, code = ''): IconName {
  const lowerName = name.toLowerCase();
  const department = code.toLowerCase().match(/^\d*([a-z]+)/)?.[1] ?? '';
  const match = CATEGORIES.find(({ names, codes = [] }) => names.some((word) => lowerName.includes(word)) || codes.some((word) => department.startsWith(word)));
  return match?.icon ?? 'book';
}

/** @deprecated Bridge for screens not rebuilt yet. Use SubjectTile. Removed once nothing imports it. */
export function getSubjectTheme(name = '', code = '', _isDark = false, customColor = '#1C66CC', customIcon?: IconName) {
  return { icon: customIcon ?? getSubjectIcon(name, code), color: customColor, bgColor: `${customColor}26` };
}
