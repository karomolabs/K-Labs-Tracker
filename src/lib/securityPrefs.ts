const PREF_PREFIX = 'klabs_security_prefs_v1_';

export interface OpeningSecurityPrefs {
  lockOnBackground: boolean;
  privacyScreen: boolean;
  idleTimeoutSeconds: 30 | 60 | 120 | 300;
}

export const DEFAULT_SECURITY_PREFS: OpeningSecurityPrefs = {
  lockOnBackground: true,
  privacyScreen: true,
  idleTimeoutSeconds: 120,
};

export function readSecurityPrefs(userId: string): OpeningSecurityPrefs {
  try {
    const raw = localStorage.getItem(`${PREF_PREFIX}${userId}`);
    if (!raw) return DEFAULT_SECURITY_PREFS;
    const parsed = JSON.parse(raw);
    const allowedTimeouts = [30, 60, 120, 300];
    return {
      lockOnBackground:
        typeof parsed?.lockOnBackground === 'boolean'
          ? parsed.lockOnBackground
          : DEFAULT_SECURITY_PREFS.lockOnBackground,
      privacyScreen:
        typeof parsed?.privacyScreen === 'boolean'
          ? parsed.privacyScreen
          : DEFAULT_SECURITY_PREFS.privacyScreen,
      idleTimeoutSeconds: allowedTimeouts.includes(parsed?.idleTimeoutSeconds)
        ? parsed.idleTimeoutSeconds
        : DEFAULT_SECURITY_PREFS.idleTimeoutSeconds,
    };
  } catch {
    return DEFAULT_SECURITY_PREFS;
  }
}

export function writeSecurityPrefs(userId: string, prefs: OpeningSecurityPrefs): void {
  try {
    localStorage.setItem(`${PREF_PREFIX}${userId}`, JSON.stringify(prefs));
    window.dispatchEvent(new CustomEvent('klabs-security-prefs-changed', { detail: { userId, prefs } }));
  } catch {
    // ignore storage errors
  }
}
