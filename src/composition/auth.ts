import "server-only";
// The presentation layer reaches authentication only through here.
export {
  exchangeCodeForSession,
  getSessionUser,
  googleSignInUrl,
  signInWithPassword,
  signOut,
  signUpWithPassword,
  type AuthFailure,
  type SessionUser,
} from "@/infrastructure/supabase/auth";
