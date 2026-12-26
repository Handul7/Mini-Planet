// Which city a visit comes from, as Cloudflare already knows it for every request.
// Nothing is looked up, written down or passed on: the answer goes back to the
// visitor's own browser, which asks for the weather there. Coordinates are
// rounded to about ten kilometres.
export function onRequestGet({ request }) {
  const { city, country, latitude, longitude, timezone } = request.cf ?? {};
  const rounded = (value) => Number.isFinite(parseFloat(value)) ? Math.round(parseFloat(value) * 10) / 10 : null;
  return Response.json(
    { city: city ?? null, country: country ?? null, lat: rounded(latitude), lon: rounded(longitude), timeZone: timezone ?? null },
    { headers: { 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff' } },
  );
}
