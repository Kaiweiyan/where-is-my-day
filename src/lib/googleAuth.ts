// Google sign-in for Drive backup, in the browser with Google Identity Services (no server).

import { GOOGLE_CLIENT_ID } from '../config';

export const DRIVE_SCOPE = 'https://www.googleapis.com/auth/drive.file';
const GIS_SRC = 'https://accounts.google.com/gsi/client';

interface TokenResponse {
  access_token?: string;
  expires_in?: number;
  error?: string;
}

interface TokenClient {
  requestAccessToken(overrides?: { prompt?: string }): void;
}

declare global {
  interface Window {
    google?: {
      accounts: {
        oauth2: {
          initTokenClient(config: {
            client_id: string;
            scope: string;
            callback: (r: TokenResponse) => void;
            error_callback?: (e: { type: string }) => void;
          }): TokenClient;
        };
      };
    };
  }
}

/** The user closed or declined the Google sign-in, or the popup was blocked. */
export class SignInCancelledError extends Error {}

export const driveBackupAvailable = () => GOOGLE_CLIENT_ID !== '';

let gisLoading: Promise<void> | null = null;

/** Loads the Google sign-in script once. Call early so a click can open the popup right away. */
export function loadGoogleSignIn(): Promise<void> {
  if (window.google?.accounts) return Promise.resolve();
  gisLoading ??= new Promise<void>((resolve, reject) => {
    const s = document.createElement('script');
    s.src = GIS_SRC;
    s.async = true;
    s.onload = () => resolve();
    s.onerror = () => {
      gisLoading = null;
      s.remove();
      reject(new Error('Could not load Google sign-in'));
    };
    document.head.append(s);
  });
  return gisLoading;
}

let cached: { token: string; expiresAt: number } | null = null;

/** Forget the token, e.g. after Google rejected it. */
export function clearAccessToken(): void {
  cached = null;
}

/**
 * Returns a Drive access token, asking the user to sign in when there is none yet.
 * Call it first thing in a click handler: browsers only allow the popup during a user gesture.
 */
export async function getAccessToken(): Promise<string> {
  if (cached && Date.now() < cached.expiresAt - 60_000) return cached.token;
  await loadGoogleSignIn();
  const oauth2 = window.google!.accounts.oauth2;
  return new Promise<string>((resolve, reject) => {
    const client = oauth2.initTokenClient({
      client_id: GOOGLE_CLIENT_ID,
      scope: DRIVE_SCOPE,
      callback: (r) => {
        if (!r.access_token) {
          reject(new SignInCancelledError(r.error ?? 'no token'));
          return;
        }
        cached = { token: r.access_token, expiresAt: Date.now() + (r.expires_in ?? 3600) * 1000 };
        resolve(r.access_token);
      },
      error_callback: (e) => reject(new SignInCancelledError(e.type)),
    });
    client.requestAccessToken({ prompt: '' });
  });
}
