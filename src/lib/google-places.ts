// Google Places API utilities with caching

interface PlaceDetails {
  name: string;
  address: string;
  lat: number;
  lng: number;
  phone?: string;
  website?: string;
  photos: string[];
  openingHours?: string[];
  types: string[];
  placeId: string;
}

export async function fetchPlaceDetails(
  placeId: string
): Promise<PlaceDetails> {
  const response = await fetch(
    `https://maps.googleapis.com/maps/api/place/details/json?place_id=${placeId}&fields=name,formatted_address,geometry,photos,types,opening_hours,formatted_phone_number,website&language=en&key=${process.env.GOOGLE_MAPS_API_KEY}`
  );

  const data = await response.json();

  if (data.status !== "OK") {
    throw new Error(`Google Places API error: ${data.status}`);
  }

  const place = data.result;

  return {
    name: place.name,
    address: place.formatted_address,
    lat: place.geometry.location.lat,
    lng: place.geometry.location.lng,
    phone: place.formatted_phone_number || undefined,
    website: place.website || undefined,
    photos:
      place.photos?.slice(0, 5).map(
        (photo: { photo_reference: string }) =>
          `https://maps.googleapis.com/maps/api/place/photo?maxwidth=800&photo_reference=${photo.photo_reference}&key=${process.env.GOOGLE_MAPS_API_KEY}`
      ) || [],
    openingHours: place.opening_hours?.weekday_text || [],
    types: place.types || [],
    placeId,
  };
}

export async function searchPlaces(
  query: string,
  location: string = "13.7563,100.5018", // Bangkok center
  radius: number = 20000 // 20km
): Promise<
  Array<{
    placeId: string;
    name: string;
    address: string;
    lat: number;
    lng: number;
  }>
> {
  const response = await fetch(
    `https://maps.googleapis.com/maps/api/place/textsearch/json?query=${encodeURIComponent(query)}&location=${location}&radius=${radius}&key=${process.env.GOOGLE_MAPS_API_KEY}`
  );

  const data = await response.json();

  if (data.status !== "OK" && data.status !== "ZERO_RESULTS") {
    throw new Error(`Google Places API error: ${data.status}`);
  }

  return (data.results || []).map(
    (place: {
      place_id: string;
      name: string;
      formatted_address: string;
      geometry: { location: { lat: number; lng: number } };
    }) => ({
      placeId: place.place_id,
      name: place.name,
      address: place.formatted_address,
      lat: place.geometry.location.lat,
      lng: place.geometry.location.lng,
    })
  );
}
