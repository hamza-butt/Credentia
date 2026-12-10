import type { DemoOutbox } from "@/domain/ports/email-sender";

/** Demo only: the fake emails, newest first. */
export const listOutbox = (deps: { outbox: DemoOutbox }) => deps.outbox.list(100);

/** Demo only: the newest shared URL sent to the viewing company, for the home page's company card. */
export async function demoShareLink(deps: { outbox: DemoOutbox }, input: { companyEmail: string }): Promise<string | null> {
  const emails = await deps.outbox.list(100);
  return emails.find((e) => e.to === input.companyEmail && e.link.includes("/s/"))?.link ?? null;
}
