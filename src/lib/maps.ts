/** Link that opens the coordinates in the device's maps app / Google Maps (works without an API key). */
export const openInMapsUrl = (lat: number, lng: number) => `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`;
