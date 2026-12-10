import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { SignUpForm } from "@/components/features/sign-up-form";
import { AuthShell } from "@/components/layout/auth-shell";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = { title: "Create an account · CREDENTIA" };

export default function RegisterPage({ searchParams }: PageProps<"/register">) {
  return (
    <AuthShell title="Create an account" description="See and share every document issued to your email.">
      <div className="grid gap-6">
        <Suspense fallback={<Skeleton className="h-80" />}>
          <SignUpWithEmail searchParams={searchParams} />
        </Suspense>
        <p className="text-center text-sm text-slate">
          Already have an account?{" "}
          <Link href="/login" className="font-medium text-brand underline-offset-3 hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </AuthShell>
  );
}

async function SignUpWithEmail({ searchParams }: { searchParams: PageProps<"/register">["searchParams"] }) {
  const { email } = await searchParams;
  return <SignUpForm email={typeof email === "string" ? email : undefined} />;
}
