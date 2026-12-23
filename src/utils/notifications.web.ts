// Browsers cannot schedule notifications without a push server, so nothing here claims to.
export async function requestNotificationPermissions(): Promise<boolean> {
  return false;
}
export async function cancelAllReminders(): Promise<void> {}
export async function scheduleClassReminders(): Promise<void> {}
