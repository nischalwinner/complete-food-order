import { getApiBase } from "../../../lib/api";

const CORS = { "Access-Control-Allow-Origin": "*" };

/** Tells the website widget which buttons to show. Readable from any site, and holds nothing private. */
export async function GET(_request: Request, { params }: { params: { slug: string } }): Promise<Response> {
  try {
    const response = await fetch(`${getApiBase()}/public/restaurants/${encodeURIComponent(params.slug)}`, { next: { revalidate: 60 } });
    if (!response.ok) return Response.json({}, { status: response.status === 404 ? 404 : 502, headers: CORS });
    const restaurant = (await response.json()) as { orderingEnabled: boolean; bookingEnabled: boolean };
    return Response.json({ order: restaurant.orderingEnabled, book: restaurant.bookingEnabled }, { headers: CORS });
  } catch {
    return Response.json({}, { status: 502, headers: CORS });
  }
}
