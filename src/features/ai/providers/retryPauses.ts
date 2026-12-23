/** Pauses before each try, in milliseconds. A busy model refuses within a second, so short tries beat one long wait. */
export const RETRY_PAUSES: readonly number[] = [0, 400, 1200, 2500, 4000, 6000];

/** With another provider to turn to, it is quicker to move on. */
export const TRIES_BEFORE_NEXT = 3;
