"use client";

import { Building2, GraduationCap, School, TriangleAlert } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { FormField } from "@/components/features/form-field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { callApi } from "@/lib/api-client";
import { cn } from "@/lib/utils";

const types = [
  { value: "university", label: "University", icon: GraduationCap },
  { value: "company", label: "Company", icon: Building2 },
  { value: "training_provider", label: "Training provider", icon: School },
] as const;

type Type = (typeof types)[number]["value"];

/** Mirrors the server's rule, only to show the hint while typing. */
function domainOf(raw: string) {
  return raw.trim().toLowerCase().replace(/^[a-z]+:\/\//, "").replace(/^www\./, "").replace(/[/?#:].*$/, "");
}

/** Two steps: the organisation, then its official contact. The server validates everything again. */
export function OrganisationRegisterForm() {
  const router = useRouter();
  const [step, setStep] = useState<1 | 2>(1);
  const [type, setType] = useState<Type | null>(null);
  const [name, setName] = useState("");
  const [domain, setDomain] = useState("");
  const [contactEmail, setContactEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const cleanDomain = domainOf(domain);
  const emailDomain = contactEmail.split("@")[1]?.trim().toLowerCase() ?? "";
  const mismatch = emailDomain.includes(".") && cleanDomain && emailDomain !== cleanDomain && !emailDomain.endsWith(`.${cleanDomain}`);
  const stepOneDone = type && name.trim().length >= 2 && /\.[a-z]{2,}$/.test(cleanDomain);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setPending(true);
    setError(null);
    try {
      await callApi("/api/organisations/register", { json: { type, name, domain, contactEmail } });
      router.push("/org");
      router.refresh();
    } catch (e) {
      setError((e as Error).message);
      setPending(false);
    }
  }

  return (
    <form onSubmit={submit} className="grid gap-6" noValidate>
      <ol className="flex items-center gap-3 text-sm" aria-label="Steps">
        {["Organisation", "Contact"].map((label, i) => (
          <li key={label} className="flex items-center gap-2" aria-current={step === i + 1 ? "step" : undefined}>
            <span
              className={cn(
                "grid size-6 place-items-center rounded-full font-heading text-xs font-semibold",
                step >= i + 1 ? "bg-brand text-white" : "bg-canvas text-slate",
              )}
            >
              {i + 1}
            </span>
            <span className={step === i + 1 ? "font-medium text-ink" : "text-slate"}>{label}</span>
            {i === 0 && <span aria-hidden className="mx-1 h-px w-8 bg-line" />}
          </li>
        ))}
      </ol>

      {step === 1 ? (
        <>
          <fieldset className="grid gap-2">
            <legend className="mb-2 text-sm font-medium text-ink">Type</legend>
            <div className="grid gap-2 sm:grid-cols-3">
              {types.map(({ value, label, icon: Icon }) => (
                <label
                  key={value}
                  className={cn(
                    "flex min-h-12 cursor-pointer items-center gap-2 rounded-lg border px-3 text-sm transition-colors duration-150 has-focus-visible:ring-3 has-focus-visible:ring-ring/50",
                    type === value ? "border-brand bg-brand-tint text-ink" : "border-line bg-surface text-slate hover:border-brand",
                  )}
                >
                  <input type="radio" name="type" value={value} checked={type === value} onChange={() => setType(value)} className="sr-only" />
                  <Icon aria-hidden className={cn("size-5", type === value ? "text-brand" : "text-slate")} />
                  {label}
                </label>
              ))}
            </div>
          </fieldset>
          <FormField id="org-name" label="Official name">
            <Input id="org-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Politehnica University of Timișoara" className="h-10" />
          </FormField>
          <FormField id="org-domain" label="Website domain" hint="Your organisation's own domain, like upt.ro. It becomes part of your digital identity.">
            <Input id="org-domain" value={domain} onChange={(e) => setDomain(e.target.value)} placeholder="e.g. upt.ro" inputMode="url" className="h-10" />
          </FormField>
          <div className="flex justify-end">
            <Button type="button" size="lg" className="h-11 px-5" disabled={!stepOneDone} onClick={() => setStep(2)}>
              Continue
            </Button>
          </div>
        </>
      ) : (
        <>
          <FormField
            id="org-contact"
            label="Official contact email"
            hint={
              mismatch ? (
                <span className="flex items-start gap-1.5 text-revoked">
                  <TriangleAlert aria-hidden className="mt-0.5 size-4 shrink-0" />
                  This email is not at {cleanDomain}. The trust authority will check it more carefully.
                </span>
              ) : (
                "The trust authority uses it to confirm the registration."
              )
            }
          >
            <Input id="org-contact" type="email" value={contactEmail} onChange={(e) => setContactEmail(e.target.value)} placeholder={`e.g. registrar@${cleanDomain || "upt.ro"}`} className="h-10" />
          </FormField>
          {error && (
            <p role="alert" className="rounded-lg bg-not-genuine-tint px-3 py-2 text-sm text-not-genuine">
              {error}
            </p>
          )}
          <div className="flex justify-between gap-3">
            <Button type="button" variant="outline" size="lg" className="h-11" onClick={() => setStep(1)}>
              Back
            </Button>
            <Button type="submit" size="lg" className="h-11 px-5" disabled={pending || !contactEmail.includes("@")}>
              {pending ? "Registering…" : "Register organisation"}
            </Button>
          </div>
        </>
      )}
    </form>
  );
}
