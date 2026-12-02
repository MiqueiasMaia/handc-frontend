import { GoTrueClient, isAuthApiError, isAuthRetryableFetchError } from '@supabase/auth-js';
import type { SignInResult, StaffAuth } from './StaffAuth';

/** What {@link SupabaseStaffAuth} is built from: public values only. */
export interface SupabaseStaffAuthOptions {
  /** The project's address: `VITE_SUPABASE_URL`. */
  readonly url: string;
  /** The project's public (publishable, or legacy anon) key: `VITE_SUPABASE_ANON_KEY`. Never a secret key. */
  readonly publicKey: string;
  /** Injectable for tests; the global `fetch` otherwise. */
  readonly fetch?: typeof fetch;
}

/** The real {@link StaffAuth}, on `@supabase/auth-js`. The session is kept in the browser until sign-out. */
export class SupabaseStaffAuth implements StaffAuth {
  private readonly client: GoTrueClient;
  private signingOut = false;

  constructor(options: SupabaseStaffAuthOptions) {
    this.client = new GoTrueClient({
      url: `${options.url.replace(/\/+$/, '')}/auth/v1`,
      headers: { apikey: options.publicKey, Authorization: `Bearer ${options.publicKey}` },
      storageKey: 'handc-supabase-auth',
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: false,
      fetch: options.fetch,
    });
  }

  async signIn(email: string, password: string): Promise<SignInResult> {
    const { data, error } = await this.client.signInWithPassword({ email, password });
    if (error) {
      // No answer at all is no internet; a 5xx is Supabase itself failing.
      if (isAuthRetryableFetchError(error)) {
        return error.status === 0 ? { kind: 'offline' } : { kind: 'unavailable' };
      }
      return isAuthApiError(error) && error.status === 400
        ? { kind: 'refused' }
        : { kind: 'unavailable' };
    }
    return data.session ? { kind: 'signedIn' } : { kind: 'unavailable' };
  }

  async signOut(): Promise<void> {
    this.signingOut = true;
    try {
      await this.client.signOut({ scope: 'local' });
    } finally {
      this.signingOut = false;
    }
  }

  async getAccessToken(): Promise<string | null> {
    const { data } = await this.client.getSession();
    return data.session?.access_token ?? null;
  }

  async currentStaff(): Promise<{ readonly name: string } | null> {
    const { data } = await this.client.getSession();
    const user = data.session?.user;
    if (user === undefined) return null;
    const given: unknown = user.user_metadata.name;
    return {
      name:
        typeof given === 'string' && given.trim() !== '' ? given.trim() : (user.email ?? user.id),
    };
  }

  onSessionEnded(callback: () => void): () => void {
    const { data } = this.client.onAuthStateChange((event) => {
      if (event === 'SIGNED_OUT' && !this.signingOut) callback();
    });
    return () => data.subscription.unsubscribe();
  }
}

/** The {@link StaffAuth} of a build that names no Supabase project: every sign-in is `notConfigured`. */
export class UnconfiguredStaffAuth implements StaffAuth {
  signIn(): Promise<SignInResult> {
    return Promise.resolve({ kind: 'notConfigured' });
  }
  signOut(): Promise<void> {
    return Promise.resolve();
  }
  getAccessToken(): Promise<string | null> {
    return Promise.resolve(null);
  }
  currentStaff(): Promise<{ readonly name: string } | null> {
    return Promise.resolve(null);
  }
  onSessionEnded(): () => void {
    return () => undefined;
  }
}
