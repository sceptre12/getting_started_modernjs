/**
 * True from the Log Out click until the shell has re-rendered with the cleared session. While it is set, the
 * logged-in guard sends the visitor to /home instead of /login, so the destination of Log Out never depends on
 * whether the session update or the route change commits first.
 */
let logOutInProgress = false;

export function startLogOut(): void {
  logOutInProgress = true;
}

export function finishLogOut(): void {
  logOutInProgress = false;
}

export function isLogOutInProgress(): boolean {
  return logOutInProgress;
}
