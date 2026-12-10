import "server-only";
import type { DemoOutbox, Email, EmailSender, OutboxEmail } from "@/domain/ports/email-sender";
import { type AdminClient, check } from "../supabase/admin-client";

/** MVP: emails are not sent, they are written to demo_outbox and shown on /demo/outbox. */
export class OutboxEmailSender implements EmailSender, DemoOutbox {
  constructor(private readonly db: AdminClient) {}

  async send(email: Email) {
    const { error } = await this.db
      .from("demo_outbox")
      .insert({ to_email: email.to, subject: email.subject, body: email.body, link: email.link });
    check(error);
  }

  async list(limit: number): Promise<OutboxEmail[]> {
    const { data, error } = await this.db
      .from("demo_outbox")
      .select()
      .order("created_at", { ascending: false })
      .limit(limit);
    check(error);
    return (data ?? []).map((row) => ({
      id: row.id,
      to: row.to_email,
      subject: row.subject,
      body: row.body,
      link: row.link ?? "",
      createdAt: new Date(row.created_at),
    }));
  }
}
