import Facility from '../models/Facility.js';
import { haversineKm, formatDistance, isValidCoord } from '../services/geoService.js';

export async function getNearbyFacilities(req, res) {
  try {
    const lat = parseFloat(req.query.lat);
    const lng = parseFloat(req.query.lng);
    const type = req.query.type || 'all';
    const limit = parseInt(req.query.limit || '20', 10);
    const radiusKm = parseFloat(req.query.radius || '50', 10);

    if (!isValidCoord(lat, lng)) {
      return res.status(400).json({ error: 'Valid latitude and longitude are required' });
    }

    const query = {};
    if (type === 'emergency') query.isEmergency = true;
    else if (type !== 'all') query.type = type;

    const facilities = await Facility.find(query).lean();

    const withDistance = facilities
      .map((f) => ({
        ...f,
        distanceKm: haversineKm(lat, lng, f.lat, f.lng),
        distanceLabel: formatDistance(haversineKm(lat, lng, f.lat, f.lng)),
        directionsUrl: `https://www.google.com/maps/dir/?api=1&destination=${f.lat},${f.lng}`,
        mapUrl: `https://maps.google.com/maps?q=${f.lat},${f.lng}&z=15&output=embed`,
      }))
      .filter((f) => f.distanceKm <= radiusKm)
      .sort((a, b) => a.distanceKm - b.distanceKm)
      .slice(0, limit);

    return res.json({
      location: { lat, lng },
      count: withDistance.length,
      facilities: withDistance,
    });
  } catch (err) {
    console.error('[facilities] nearby error:', err);
    return res.status(500).json({ error: 'Failed to find nearby facilities' });
  }
}

export async function listFacilityTypes(req, res) {
  try {
    const types = await Facility.distinct('type');
    return res.json({ types });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to load facility types' });
  }
}
