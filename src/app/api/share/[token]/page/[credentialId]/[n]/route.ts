import { z } from "zod";
import { getContainer } from "@/composition/container";
import { route } from "../../../../../_lib/http";

const PageNumber = z.coerce.number().int("Page numbers are whole numbers.").min(1).max(500);

/** Public: one watermarked PNG page, only while the share is active and only for a document in it. */
export const GET = route(async (_request, { params }: RouteContext<"/api/share/[token]/page/[credentialId]/[n]">) => {
  const { token, credentialId, n } = await params;
  const png = await getContainer().renderSharePage({
    token,
    credentialId: decodeURIComponent(credentialId),
    pageNumber: PageNumber.parse(n),
  });
  return new Response(Buffer.from(png), {
    headers: {
      "Content-Type": "image/png",
      "Content-Disposition": "inline",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
      "X-Robots-Tag": "noindex",
    },
  });
});
