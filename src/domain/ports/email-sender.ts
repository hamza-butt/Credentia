export type Email = {
  to: string;
  subject: string;
  body: string;
  /** The main button in the email. */
  link: string;
};

export interface EmailSender {
  send(email: Email): Promise<void>;
}

export type OutboxEmail = Email & { id: string; createdAt: Date };

/** Demo only: reads back the emails the app "sent". */
export interface DemoOutbox {
  list(limit: number): Promise<OutboxEmail[]>;
}
