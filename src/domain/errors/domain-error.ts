/** Base of every business error. `code` is stable and is what the API returns. */
export abstract class DomainError extends Error {
  abstract readonly code: string;
  constructor(message: string) {
    super(message);
    this.name = new.target.name;
  }
}

/** Input breaks a business rule (bad email, not a PDF, unknown type). */
export class InvalidInput extends DomainError {
  readonly code = "invalid_input";
}

export class NotFound extends DomainError {
  readonly code = "not_found";
}

/** Signed in, but not allowed to do this (not the owner, not the trust authority). */
export class Forbidden extends DomainError {
  readonly code = "forbidden";
}

export class OrganisationNotVerified extends DomainError {
  readonly code = "organisation_not_verified";
}

/** Stored data failed its integrity check: wrong key, changed ciphertext or wrong context. */
export class IntegrityError extends DomainError {
  readonly code = "integrity_error";
}

/** The action does not fit the current state (already registered, already revoked, not pending). */
export class InvalidState extends DomainError {
  readonly code = "invalid_state";
}
