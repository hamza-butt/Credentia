import type { OrganisationSummary } from "@/application/views";
import { StatusBadge } from "@/components/features/status-badge";
import { formatDate } from "@/lib/format";

const nextSteps = [
  { title: "The trust authority reviews your registration", text: "It checks the organisation, its website domain and the contact email." },
  { title: "Your organisation gets its digital stamp", text: "On approval a key pair is created for you. The private key never leaves CREDENTIA unencrypted." },
  { title: "You issue documents", text: "Upload a PDF with the recipient's email. Every document you issue can be checked by anyone." },
];

/** What a pending or rejected organisation sees instead of the issue form. */
export function VerificationStatusPanel({ organisation }: { organisation: OrganisationSummary }) {
  const rejected = organisation.status === "rejected";
  return (
    <section className="mx-auto grid max-w-2xl gap-8 rounded-2xl border border-line bg-surface p-6 sm:p-10">
      <div className="grid justify-items-start gap-4">
        <StatusBadge status={rejected ? "org_rejected" : "org_pending"} />
        <h1 className="text-2xl font-semibold text-ink sm:text-3xl">
          {rejected ? "Registration not approved" : "Waiting for verification"}
        </h1>
        <p className="text-base text-slate">
          {rejected ? (
            <>
              The trust authority did not approve <span className="font-medium text-ink">{organisation.name}</span>:{" "}
              <span className="text-ink">{organisation.rejectionReason}</span> Contact the trust authority to register again.
            </>
          ) : (
            <>
              <span className="font-medium text-ink">{organisation.name}</span> was registered on {formatDate(organisation.createdAt)}.
              You can sign in as usual; issuing unlocks once it is verified.
            </>
          )}
        </p>
      </div>
      {!rejected && (
        <ol className="grid gap-5 border-t border-line pt-6">
          {nextSteps.map((step, i) => (
            <li key={step.title} className="flex gap-4">
              <span className="grid size-7 shrink-0 place-items-center rounded-full bg-canvas font-heading text-sm font-semibold text-slate">
                {i + 1}
              </span>
              <div className="grid gap-0.5">
                <p className="font-medium text-ink">{step.title}</p>
                <p className="text-sm text-slate">{step.text}</p>
              </div>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
