import type { ConnectionCheck } from './useConnectionCheck';

/** The one-line status of a connection, such as "In use, key saved". */
export function describeConnection(role: string, check: ConnectionCheck, untested: string): string {
  const state = { idle: untested, checking: 'testing…', passed: 'working', failed: 'not working' }[check.status];
  return `${role}, ${state}`;
}
