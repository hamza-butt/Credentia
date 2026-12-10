import { randomBytes } from "node:crypto";

// Prints a fresh platform master key. It wraps every file key and organisation private key.
console.log(`MASTER_KEY=${randomBytes(32).toString("base64")}`);
