/** Ready-made subject lists that colleges publish. */

export interface PresetCourse {
  code: string;
  name: string;
  credits: number;
}

export interface PresetList {
  name: string;
  /** Semester numbers this list is for. First-year cycles fit two. */
  semesters: readonly number[];
  courses: readonly PresetCourse[];
}

export interface PresetBranch {
  name: string;
  /** Short forms students write in their profile. */
  aliases: readonly string[];
  lists: readonly PresetList[];
}

export interface PresetCollege {
  name: string;
  branches: readonly PresetBranch[];
}
