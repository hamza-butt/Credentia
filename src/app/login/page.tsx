import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { DemoSignIn } from "@/components/features/demo-sign-in";
import { SignInForm } from "@/components/features/sign-in-form";
import { AuthShell } from "@/components/layout/auth-shell";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = { title: "Sign in · CREDENTIA" };

export default function LoginPage({ searchParams }: PageProps<"/login">) {
  return (
    <AuthShell title="Sign in" description="Choose a demo account, or sign in with your email.">
      <div className="grid gap-6">
        <DemoSignIn />
        <div className="flex items-center gap-3 text-xs text-slate">
          <span className="h-px flex-1 bg-line" />
          or with email
          <span className="h-px flex-1 bg-line" />
        </div>
        <Suspense fallback={<Skeleton className="h-64" />}>
          <SignInWithParams searchParams={searchParams} />
        </Suspense>
        <p className="text-center text-sm text-slate">
          New here?{" "}
          <Link href="/register" className="font-medium text-brand underline-offset-3 hover:underline">
            Create an account
          </Link>
        </p>
      </div>
    </AuthShell>
  );
}

async function SignInWithParams({ searchParams }: { searchParams: PageProps<"/login">["searchParams"] }) {
  const { next, error } = await searchParams;
  return <SignInForm next={typeof next === "string" ? next : undefined} linkError={typeof error === "string" ? error : undefined} />;
}
