import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { useLiveQuery } from 'dexie-react-hooks';
import { clearUserLocalData, db, enforceUserIsolation } from '@/lib/dexie';
import {
  getSupabaseClient,
  isGoogleAuthEnabled,
  isSupabaseConfigured,
} from '@/lib/supabase';
import { upsertProfile } from '@/services/dataService';
import { pullRemoteData } from '@/services/syncService';
import { useTheme } from '@/hooks/useTheme';
import type { ProfileRecord, UserPreferencesRecord } from '@/types/database';

interface AuthContextValue {
  user: User | null;
  session: Session | null;
  profile: ProfileRecord | null;
  preferences: UserPreferencesRecord | null;
  loading: boolean;
  isConfigured: boolean;
  googleEnabled: boolean;
  signUp: (params: {
    fullName: string;
    email: string;
    password: string;
  }) => Promise<{ requiresEmailVerification: boolean }>;
  signIn: (params: { email: string; password: string }) => Promise<void>;
  signInWithGoogle: () => Promise<void>;
  signOut: () => Promise<void>;
  refreshUserData: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const { setTheme } = useTheme();

  const profile = useLiveQuery(
    async () => {
      if (!user) return null;
      return (await db.profiles.where('user_id').equals(user.id).first()) ?? null;
    },
    [user?.id],
    null
  );

  const preferences = useLiveQuery(
    async () => {
      if (!user) return null;
      return (
        (await db.user_preferences.where('user_id').equals(user.id).first()) ??
        null
      );
    },
    [user?.id],
    null
  );

  useEffect(() => {
    if (preferences?.theme) {
      setTheme(preferences.theme);
    }
  }, [preferences?.theme, setTheme]);

  const hydrateUserSession = useCallback(async (nextUser: User) => {
    await enforceUserIsolation(nextUser.id);
    if (navigator.onLine) {
      await pullRemoteData(nextUser.id);
    }

    const existingProfile = await db.profiles
      .where('user_id')
      .equals(nextUser.id)
      .first();

    if (!existingProfile) {
      const metadataName =
        typeof nextUser.user_metadata?.full_name === 'string'
          ? nextUser.user_metadata.full_name
          : '';
      await upsertProfile(nextUser.id, {
        full_name: metadataName,
        email: nextUser.email ?? '',
      });
    }
  }, []);

  useEffect(() => {
    if (!isSupabaseConfigured) {
      setLoading(false);
      return;
    }

    const supabase = getSupabaseClient();
    let mounted = true;

    supabase.auth
      .getSession()
      .then(async ({ data }) => {
        if (!mounted) return;
        setSession(data.session);
        setUser(data.session?.user ?? null);
        if (data.session?.user) {
          await hydrateUserSession(data.session.user);
        }
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });

    const { data: authListener } = supabase.auth.onAuthStateChange(
      async (event, nextSession) => {
        setSession(nextSession);
        setUser(nextSession?.user ?? null);

        if (event === 'SIGNED_OUT') {
          await clearUserLocalData();
          return;
        }

        if (nextSession?.user) {
          await hydrateUserSession(nextSession.user);
        }
      }
    );

    return () => {
      mounted = false;
      authListener.subscription.unsubscribe();
    };
  }, [hydrateUserSession]);

  const signUp = useCallback(
    async (params: { fullName: string; email: string; password: string }) => {
      const supabase = getSupabaseClient();
      const { data, error } = await supabase.auth.signUp({
        email: params.email,
        password: params.password,
        options: {
          data: {
            full_name: params.fullName,
          },
          emailRedirectTo: `${window.location.origin}/login`,
        },
      });

      if (error) throw error;

      const requiresEmailVerification = !data.session;
      if (data.user && data.session) {
        await hydrateUserSession(data.user);
      }
      return { requiresEmailVerification };
    },
    [hydrateUserSession]
  );

  const signIn = useCallback(
    async (params: { email: string; password: string }) => {
      const supabase = getSupabaseClient();
      const { data, error } = await supabase.auth.signInWithPassword({
        email: params.email,
        password: params.password,
      });

      if (error) throw error;
      if (data.user) {
        await hydrateUserSession(data.user);
      }
    },
    [hydrateUserSession]
  );

  const signInWithGoogle = useCallback(async () => {
    if (!isGoogleAuthEnabled) {
      throw new Error(
        'Google Sign-In is not configured for this deployment. Enable Google OAuth in Supabase Auth and set VITE_ENABLE_GOOGLE_AUTH=true.'
      );
    }
    const supabase = getSupabaseClient();
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: `${window.location.origin}/dashboard`,
      },
    });
    if (error) throw error;
  }, []);

  const signOut = useCallback(async () => {
    const activeUserId = user?.id;
    if (isSupabaseConfigured) {
      const supabase = getSupabaseClient();
      await supabase.auth.signOut();
    }
    await clearUserLocalData(activeUserId);
    setSession(null);
    setUser(null);
  }, [user?.id]);

  const refreshUserData = useCallback(async () => {
    if (!user) return;
    await hydrateUserSession(user);
  }, [user, hydrateUserSession]);

  return (
    <AuthContext.Provider
      value={{
        user,
        session,
        profile,
        preferences,
        loading,
        isConfigured: isSupabaseConfigured,
        googleEnabled: isGoogleAuthEnabled,
        signUp,
        signIn,
        signInWithGoogle,
        signOut,
        refreshUserData,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}