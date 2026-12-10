import { execSync } from "node:child_process";

// Every e2e run starts from the seeded demo state.
export default function globalSetup() {
  execSync("npm run seed", { stdio: "inherit" });
}
