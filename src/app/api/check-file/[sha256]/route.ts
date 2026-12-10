import { getContainer } from "@/composition/container";
import { ok, route } from "../../_lib/http";

/** Public: is this exact file (by SHA-256, computed in the browser) on the ledger? Never the holder's email. */
export const GET = route(async (_request, { params }: RouteContext<"/api/check-file/[sha256]">) => {
  const { sha256 } = await params;
  return ok(await getContainer().checkFile({ sha256 }));
});
