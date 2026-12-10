// CSV template download for feed imports — example columns with one sample row.
const TEMPLATE = `title,start_at,end_at,description,venue_name,suburb,state_region,country,postcode,latitude,longitude,category,is_free,price_note,organiser_name,source_url,image_url
Carlton Farmers Market,2026-12-19T08:00:00,2026-12-19T13:00:00,Fresh produce and street food every Saturday morning.,Carlton Gardens,Carlton,Victoria,Australia,3053,-37.8044,144.9660,Markets and food,true,,Carlton Community Group,https://example.org/carlton-market,
Summer Night Sessions,2026-12-27T19:00:00,2026-12-27T22:00:00,Live acoustic music from local artists.,Town Hall,Ponsonby,Auckland,New Zealand,1011,-36.8522,174.7450,Music and arts,false,From $15,Ponsonby Arts Trust,https://example.org/night-sessions,`;

export async function GET() {
  return new Response(TEMPLATE, {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': 'attachment; filename="eventbeacon-feed-template.csv"',
    },
  });
}
