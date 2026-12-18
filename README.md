# Tourist Salesperson

Pick the places you want to see in a city and get the shortest order to visit them: a travelling-salesperson (TSP) solver over real travel distances, drawn on a Google Map, with an itinerary of place cards.

## Setup

```bash
npm install
cp .env.example .env.local   # then put your key in it
npm run dev
```

`.env.local`:

```
VITE_GOOGLE_MAPS_API_KEY=your-key
VITE_GOOGLE_MAP_ID=           # optional, defaults to DEMO_MAP_ID
```

Enable these APIs for the key in Google Cloud:

| API | Used for |
| --- | --- |
| Maps JavaScript API | the map and markers |
| Places API (New) | search autocomplete, place details and photos |
| Routes API | travel distance matrix and street routes between stops |
| Street View Static API | card image when a place has no photos |

If the Routes API is not enabled, the app still works: distances fall back to straight-line estimates and the map shows straight lines, with a notice in the results.

For production, create a Map ID in the Cloud console (Advanced Markers need one) and restrict the key to your domain.

## How it works

1. **Search** (`PlaceSearch`, `usePlaceAutocomplete`): Places API (New) autocomplete, biased to the visible map, with session tokens. Picking a city or region moves the map there; picking anything else adds it to the list.
2. **Settings**: number of days, travel mode (walk, bike, transit, drive) and an optional hotel/Airbnb/host where each day starts and ends.
3. **Optimize** (`lib/planTrip.ts`):
   - fetches a distance matrix between every pair of points (`RouteMatrix.computeRouteMatrix`, chunked to the API limits);
   - solves the TSP in a Web Worker (`lib/tsp.ts`), minimising distance:
     - up to 13 points: exact Held–Karp dynamic programming;
     - more: multi-start nearest neighbour + 2-opt + Or-opt;
     - with no hotel, each day is an open path (free start and end); with a hotel, a loop from and back to it;
     - multi-day: one big tour is cut into balanced consecutive chunks (every rotation tried, by dynamic programming), then each day is re-optimised;
   - fetches the street route for each leg (`Route.computeRoutes`) to draw on the map.
4. **Results**: per-day coloured route lines that draw themselves on the map, numbered markers, and a sidebar itinerary with photo (or Street View), category, rating, summary, today's hours, links, and the time and distance of each leg with a Google Maps directions link.

## Scripts

- `npm run dev`: dev server
- `npm run build`: type-check and build
- `npm run lint`: oxlint
