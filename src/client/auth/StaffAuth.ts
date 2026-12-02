/** What signing in gave. */
export type SignInResult =
  | { readonly kind: 'signedIn' }
  /** Wrong e-mail or password. Never says which. */
  | { readonly kind: 'refused' }
  /** Supabase could not be reached: no internet. */
  | { readonly kind: 'offline' }
  /** Supabase answered, but not with a session or a refusal. */
  | { readonly kind: 'unavailable' }
  /** This build names no Supabase project. */
  | { readonly kind: 'notConfigured' };

/** The browser's side of staff sign-in (Supabase Auth). Screens reach it through the gate only. */
export interface StaffAuth {
  signIn(email: string, password: string): Promise<SignInResult>;
  /** Forgets this browser's session, even offline. */
  signOut(): Promise<void>;
  /** The current access token, refreshed if it is about to expire; `null` when signed out. */
  getAccessToken(): Promise<string | null>;
  /** Who is signed in, for the top bar; `null` when signed out. */
  currentStaff(): Promise<{ readonly name: string } | null>;
  /** Calls `callback` when the session ends without the user asking (the account was removed). Returns a stop function. */
  onSessionEnded(callback: () => void): () => void;
}
