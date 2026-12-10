import { getContainer } from "@/composition/container";
import { ok, route } from "../../_lib/http";

const STATUS = { unknown: 404, expired: 410, cancelled: 410, active: 200 } as const;

/** Public: the four checks and details per document, never the PDF. Counts as an open. */
export const GET = route(async (_request, { params }: RouteContext<"/api/share/[token]">) => {
  const { token } = await params;
  const view = await getContainer().viewShare({ token, countOpen: true });
  return ok(view, STATUS[view.state]);
});
