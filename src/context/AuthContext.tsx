
import React, { createContext, useState, useEffect, useContext } from "react";
import { supabase } from "@/integrations/supabase/client";

type User = {
  id: string;
  email: string;
  full_name?: string;
  grade?: string;
  isAdmin?: boolean;
  isClubAdmin?: boolean;
};

type AuthContextType = {
  user: User | null;
  loading: boolean;
  signIn: (email: string, password: string) => ReturnType<typeof supabase.auth.signInWithPassword>;
  signOut: () => Promise<void>;
  signUp: (options: {email: string; password: string; full_name: string; grade: string;}) => ReturnType<typeof supabase.auth.signUp>;
  resendVerification: (email: string) => ReturnType<typeof supabase.auth.resend>;
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    console.log('Setting up auth state listener');
    
    // Set up auth state listener first
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        console.log('Auth state changed:', event, session?.user?.id);
        
        if (session?.user) {
          // Use setTimeout to prevent deadlock when calling other Supabase functions
          setTimeout(async () => {
            try {
              const { data: profile, error: profileError } = await supabase
                .from('users')
                .select('full_name, grade, is_admin')
                .eq('id', session.user.id)
                .single();
              if (profileError) {
                console.error('Error fetching user profile:', profileError);
              }
              const { data: clubAdminRows, error: clubAdminError } = await supabase
                .from('club_admins')
                .select('club_id')
                .eq('user_id', session.user.id);

              if (clubAdminError) {
                console.error('Error fetching club administrator assignments:', clubAdminError);
              }
              
              setUser({
                id: session.user.id,
                email: session.user.email!,
                full_name: profile?.full_name,
                grade: profile?.grade?.toString(),
                isAdmin: Boolean(profile?.is_admin),
                isClubAdmin: (clubAdminRows || []).length > 0
              });
            } catch (error) {
              console.error('Error fetching user profile:', error);
              // Fallback to basic user data
              setUser({
                id: session.user.id,
                email: session.user.email!,
                full_name: session.user.user_metadata?.full_name,
                grade: session.user.user_metadata?.grade,
                isAdmin: false,
                isClubAdmin: false
              });
            }
            setLoading(false);
          }, 0);
        } else {
          setUser(null);
          setLoading(false);
        }
      }
    );

    // Then check for existing session
    const checkSession = async () => {
      try {
        const { data: { session }, error } = await supabase.auth.getSession();
        if (error) {
          console.error('Error getting session:', error);
          setLoading(false);
          return;
        }
        
        if (!session) {
          setLoading(false);
        }
        // If session exists, the auth state change listener will handle it
      } catch (error) {
        console.error('Error in checkSession:', error);
        setLoading(false);
      }
    };

    checkSession();

    return () => {
      console.log('Cleaning up auth subscription');
      subscription.unsubscribe();
    };
  }, []);

  const signIn = async (email: string, password: string) => {
    setLoading(true);
    try {
      const result = await supabase.auth.signInWithPassword({ email, password });
      if (result.error) setLoading(false);
      return result;
    } catch (error) {
      setLoading(false);
      throw error;
    }
  };

  const signOut = async () => {
    try {
      await supabase.auth.signOut();
      setUser(null);
    } catch (error) {
      console.error('Error signing out:', error);
    }
  };

  const signUp = async ({ email, password, full_name, grade }: { email: string; password: string; full_name: string; grade: string; }) => {
    const redirectUrl = `${window.location.origin}/`;
    
    return await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: redirectUrl,
        data: { full_name, grade }
      }
    });
  };

  const resendVerification = async (email: string) => {
    return await supabase.auth.resend({
      type: "signup",
      email,
      options: {
        emailRedirectTo: `${window.location.origin}/`,
      },
    });
  };

  return (
    <AuthContext.Provider value={{ user, loading, signIn, signOut, signUp, resendVerification }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
