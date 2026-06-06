import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert,
  Avatar,
  Box,
  Button,
  Chip,
  CircularProgress,
  Dialog,
  DialogContent,
  DialogTitle,
  Divider,
  IconButton,
  Paper,
  Stack,
  Tooltip,
  Typography,
} from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import ExploreOutlinedIcon from '@mui/icons-material/ExploreOutlined';
import LocationOnIcon from '@mui/icons-material/LocationOn';
import MapOutlinedIcon from '@mui/icons-material/MapOutlined';
import MyLocationIcon from '@mui/icons-material/MyLocation';
import OpenInNewIcon from '@mui/icons-material/OpenInNew';
import PersonPinCircleOutlinedIcon from '@mui/icons-material/PersonPinCircleOutlined';

const GOOGLE_MAPS_SCRIPT_ID = 'google-maps-javascript-api';
const googleMapsApiKey = process.env.REACT_APP_GOOGLE_MAPS_API_KEY;

const cityCoordinates = {
  aley: { lat: 33.8106, lng: 35.5978 },
  baabda: { lat: 33.8339, lng: 35.5442 },
  beirut: { lat: 33.8938, lng: 35.5018 },
  byblos: { lat: 34.1230, lng: 35.6519 },
  jbeil: { lat: 34.1230, lng: 35.6519 },
  jounieh: { lat: 33.9808, lng: 35.6178 },
  lebanon: { lat: 33.8547, lng: 35.8623 },
  sidon: { lat: 33.5571, lng: 35.3729 },
  saida: { lat: 33.5571, lng: 35.3729 },
  tripoli: { lat: 34.4367, lng: 35.8497 },
  tyre: { lat: 33.2705, lng: 35.2038 },
  sour: { lat: 33.2705, lng: 35.2038 },
  zahle: { lat: 33.8463, lng: 35.9019 },
  'zahleh': { lat: 33.8463, lng: 35.9019 },
};

function normalize(value = '') {
  return String(value).trim().toLowerCase();
}

function getTrainerName(trainer) {
  return trainer?.user?.name || trainer?.name || 'Trainer';
}

function getTrainerLocation(trainer) {
  return (
    trainer?.mapLocation?.address
    || trainer?.mapLocation?.city
    || trainer?.user?.location
    || trainer?.location
    || ''
  );
}

function getTrainerAddress(trainer) {
  const savedAddress = trainer?.mapLocation?.address;
  if (savedAddress) return savedAddress;
  const location = getTrainerLocation(trainer);
  if (!location) return 'Lebanon';
  return normalize(location).includes('lebanon') ? location : `${location}, Lebanon`;
}

export function getTrainerMapsUrl(trainer) {
  const query = `${getTrainerName(trainer)} ${getTrainerAddress(trainer)}`;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}

function getSavedCoordinates(trainer) {
  const lat = Number(trainer?.mapLocation?.lat);
  const lng = Number(trainer?.mapLocation?.lng);
  if (Number.isFinite(lat) && Number.isFinite(lng)) return { lat, lng };
  return null;
}

function getPresetCoordinates(location) {
  const key = normalize(location);
  if (!key) return null;
  if (cityCoordinates[key]) return cityCoordinates[key];
  const matchedKey = Object.keys(cityCoordinates).find((city) => key.includes(city));
  return matchedKey ? cityCoordinates[matchedKey] : null;
}

function escapeHtml(value = '') {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function loadGoogleMapsScript() {
  if (!googleMapsApiKey) {
    return Promise.reject(new Error('Missing Google Maps API key'));
  }
  if (window.google?.maps) return Promise.resolve(window.google.maps);

  const existingScript = document.getElementById(GOOGLE_MAPS_SCRIPT_ID);
  if (existingScript) {
    return new Promise((resolve, reject) => {
      existingScript.addEventListener('load', () => resolve(window.google.maps), { once: true });
      existingScript.addEventListener('error', reject, { once: true });
    });
  }

  return new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.id = GOOGLE_MAPS_SCRIPT_ID;
    script.src = `https://maps.googleapis.com/maps/api/js?key=${googleMapsApiKey}`;
    script.async = true;
    script.defer = true;
    script.onload = () => resolve(window.google.maps);
    script.onerror = reject;
    document.head.appendChild(script);
  });
}

function distanceKm(from, to) {
  if (!from || !to) return null;
  const earthRadius = 6371;
  const dLat = ((to.lat - from.lat) * Math.PI) / 180;
  const dLng = ((to.lng - from.lng) * Math.PI) / 180;
  const lat1 = (from.lat * Math.PI) / 180;
  const lat2 = (to.lat * Math.PI) / 180;
  const a = Math.sin(dLat / 2) ** 2
    + Math.sin(dLng / 2) ** 2 * Math.cos(lat1) * Math.cos(lat2);
  return earthRadius * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function buildMapInfoWindow(trainer) {
  const name = escapeHtml(getTrainerName(trainer));
  const location = escapeHtml(getTrainerLocation(trainer) || 'Lebanon');
  const specialties = escapeHtml((trainer?.specialties || []).slice(0, 2).join(', ') || 'Personal training');
  const price = Number(trainer?.pricePerSession || 0);
  return `
    <div style="font-family: Arial, sans-serif; max-width: 220px;">
      <div style="font-weight: 800; font-size: 15px; margin-bottom: 4px;">${name}</div>
      <div style="color: #667; font-size: 13px; margin-bottom: 6px;">${location}</div>
      <div style="font-size: 13px; margin-bottom: 8px;">${specialties}</div>
      ${price ? `<div style="color: #e53935; font-weight: 800;">$${price}/session</div>` : ''}
    </div>
  `;
}

const TrainerMapDialog = ({ open, onClose, trainers }) => {
  const mapNodeRef = useRef(null);
  const mapRef = useRef(null);
  const infoWindowRef = useRef(null);
  const markersRef = useRef({});
  const userMarkerRef = useRef(null);
  const [mapStatus, setMapStatus] = useState('idle');
  const [mapError, setMapError] = useState('');
  const [resolvedCoordinates, setResolvedCoordinates] = useState({});
  const [selectedTrainerId, setSelectedTrainerId] = useState('');
  const [userLocation, setUserLocation] = useState(null);
  const [locating, setLocating] = useState(false);

  const trainerPlaces = useMemo(() => (
    trainers.map((trainer) => {
      const location = getTrainerLocation(trainer);
      const position = getSavedCoordinates(trainer)
        || resolvedCoordinates[trainer._id]
        || getPresetCoordinates(location);
      const distance = distanceKm(userLocation, position);
      return {
        trainer,
        position,
        distance,
        name: getTrainerName(trainer),
        location,
      };
    }).sort((a, b) => {
      if (a.distance == null && b.distance == null) return a.name.localeCompare(b.name);
      if (a.distance == null) return 1;
      if (b.distance == null) return -1;
      return a.distance - b.distance;
    })
  ), [trainers, resolvedCoordinates, userLocation]);

  const mappedCount = trainerPlaces.filter((place) => place.position).length;

  useEffect(() => {
    if (!open || !googleMapsApiKey) return;
    let cancelled = false;

    setMapStatus('loading');
    setMapError('');
    loadGoogleMapsScript()
      .then(() => {
        if (cancelled || !mapNodeRef.current) return;
        if (!mapRef.current) {
          mapRef.current = new window.google.maps.Map(mapNodeRef.current, {
            center: cityCoordinates.lebanon,
            zoom: 8,
            mapTypeControl: false,
            streetViewControl: false,
            fullscreenControl: true,
          });
          infoWindowRef.current = new window.google.maps.InfoWindow();
        }
        setMapStatus('ready');
      })
      .catch(() => {
        if (!cancelled) {
          setMapStatus('error');
          setMapError('Google Maps could not load. Check your API key and Maps JavaScript API settings.');
        }
      });

    return () => {
      cancelled = true;
    };
  }, [open]);

  useEffect(() => {
    if (!open || mapStatus !== 'ready') return;
    const unknownPlaces = trainerPlaces.filter((place) => !place.position && place.location);
    if (!unknownPlaces.length) return;

    const geocoder = new window.google.maps.Geocoder();
    let cancelled = false;

    unknownPlaces.slice(0, 15).forEach((place, index) => {
      window.setTimeout(() => {
        geocoder.geocode({ address: getTrainerAddress(place.trainer) }, (results, status) => {
          if (cancelled || status !== 'OK' || !results?.[0]) return;
          const location = results[0].geometry.location;
          setResolvedCoordinates((prev) => ({
            ...prev,
            [place.trainer._id]: { lat: location.lat(), lng: location.lng() },
          }));
        });
      }, index * 180);
    });

    return () => {
      cancelled = true;
    };
  }, [open, mapStatus, trainerPlaces]);

  useEffect(() => {
    if (mapStatus !== 'ready' || !mapRef.current || !window.google?.maps) return;

    Object.values(markersRef.current).forEach(({ marker }) => marker.setMap(null));
    markersRef.current = {};

    const bounds = new window.google.maps.LatLngBounds();
    const placesWithPositions = trainerPlaces.filter((place) => place.position);

    placesWithPositions.forEach((place, index) => {
      const marker = new window.google.maps.Marker({
        map: mapRef.current,
        position: place.position,
        title: place.name,
        label: {
          text: String(index + 1),
          color: '#fff',
          fontWeight: '800',
        },
        icon: {
          path: window.google.maps.SymbolPath.CIRCLE,
          scale: 15,
          fillColor: '#e53935',
          fillOpacity: 1,
          strokeColor: '#ffffff',
          strokeWeight: 3,
        },
      });

      marker.addListener('click', () => {
        setSelectedTrainerId(place.trainer._id);
        infoWindowRef.current.setContent(buildMapInfoWindow(place.trainer));
        infoWindowRef.current.open(mapRef.current, marker);
      });

      markersRef.current[place.trainer._id] = { marker, place };
      bounds.extend(place.position);
    });

    if (userLocation) {
      bounds.extend(userLocation);
      if (userMarkerRef.current) userMarkerRef.current.setMap(null);
      userMarkerRef.current = new window.google.maps.Marker({
        map: mapRef.current,
        position: userLocation,
        title: 'Your location',
        icon: {
          path: window.google.maps.SymbolPath.CIRCLE,
          scale: 9,
          fillColor: '#1976d2',
          fillOpacity: 1,
          strokeColor: '#ffffff',
          strokeWeight: 3,
        },
      });
    }

    if (placesWithPositions.length || userLocation) {
      mapRef.current.fitBounds(bounds, 70);
      if (placesWithPositions.length === 1 && !userLocation) {
        mapRef.current.setZoom(11);
      }
    }
  }, [trainerPlaces, mapStatus, userLocation]);

  const focusTrainer = (trainerId) => {
    setSelectedTrainerId(trainerId);
    const markerEntry = markersRef.current[trainerId];
    if (!markerEntry || !mapRef.current) return;
    mapRef.current.panTo(markerEntry.place.position);
    mapRef.current.setZoom(12);
    infoWindowRef.current.setContent(buildMapInfoWindow(markerEntry.place.trainer));
    infoWindowRef.current.open(mapRef.current, markerEntry.marker);
  };

  const useMyLocation = () => {
    if (!navigator.geolocation) {
      setMapError('Your browser does not support location detection.');
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setUserLocation({
          lat: position.coords.latitude,
          lng: position.coords.longitude,
        });
        setLocating(false);
      },
      () => {
        setMapError('Could not access your location. Check browser location permission.');
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="lg" keepMounted>
      <DialogTitle sx={{ px: { xs: 2, md: 3 }, py: 2 }}>
        <Stack direction="row" spacing={2} justifyContent="space-between" alignItems="center">
          <Stack direction="row" spacing={1.2} alignItems="center">
            <Box sx={{ width: 42, height: 42, borderRadius: 1.3, bgcolor: '#ffebee', color: '#e53935', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <MapOutlinedIcon />
            </Box>
            <Box>
              <Typography sx={{ fontWeight: 900, fontSize: { xs: 19, md: 23 }, color: '#17212b' }}>
                Trainer map
              </Typography>
              <Typography sx={{ color: '#657483', fontSize: 14 }}>
                {mappedCount} of {trainers.length} trainers have mappable locations.
              </Typography>
            </Box>
          </Stack>
          <IconButton onClick={onClose}>
            <CloseIcon />
          </IconButton>
        </Stack>
      </DialogTitle>
      <DialogContent dividers sx={{ p: 0, bgcolor: '#f5f7fa' }}>
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: { xs: '1fr', md: '360px minmax(0, 1fr)' },
            minHeight: { xs: 'auto', md: 620 },
          }}
        >
          <Box sx={{ p: { xs: 1.5, md: 2 }, borderRight: { md: '1px solid #e0e7ef' }, bgcolor: '#fff' }}>
            <Stack direction={{ xs: 'column', sm: 'row', md: 'column' }} spacing={1} sx={{ mb: 1.5 }}>
              <Button
                variant="contained"
                startIcon={locating ? <CircularProgress size={16} color="inherit" /> : <MyLocationIcon />}
                onClick={useMyLocation}
                disabled={locating}
                sx={{ bgcolor: '#e53935', fontWeight: 800, textTransform: 'none', borderRadius: 1.5, '&:hover': { bgcolor: '#c62828' } }}
              >
                Use my location
              </Button>
              <Button
                variant="outlined"
                startIcon={<ExploreOutlinedIcon />}
                href="https://www.google.com/maps"
                target="_blank"
                rel="noopener noreferrer"
                sx={{ color: '#17212b', borderColor: '#d7e0e8', fontWeight: 800, textTransform: 'none', borderRadius: 1.5 }}
              >
                Open Google Maps
              </Button>
            </Stack>

            {!googleMapsApiKey && (
              <Alert severity="info" sx={{ mb: 1.5 }}>
                Add `REACT_APP_GOOGLE_MAPS_API_KEY` to `frontend/.env` to show the interactive map here.
              </Alert>
            )}
            {mapError && (
              <Alert severity="warning" sx={{ mb: 1.5 }}>
                {mapError}
              </Alert>
            )}

            <Stack spacing={1.1} sx={{ maxHeight: { xs: 360, md: 500 }, overflowY: 'auto', pr: 0.5 }}>
              {trainerPlaces.map((place, index) => {
                const selected = selectedTrainerId === place.trainer._id;
                return (
                  <Paper
                    key={place.trainer._id}
                    elevation={0}
                    onClick={() => focusTrainer(place.trainer._id)}
                    sx={{
                      p: 1.3,
                      borderRadius: 1.5,
                      border: selected ? '1px solid #e53935' : '1px solid #e0e7ef',
                      bgcolor: selected ? '#fff5f5' : '#fff',
                      cursor: place.position ? 'pointer' : 'default',
                    }}
                  >
                    <Stack direction="row" spacing={1.2} alignItems="center">
                      <Avatar
                        src={place.trainer.profilePicture || place.trainer.user?.profilePicture || ''}
                        sx={{ bgcolor: '#e53935', width: 44, height: 44, fontWeight: 900 }}
                      >
                        {place.name.charAt(0)}
                      </Avatar>
                      <Box sx={{ minWidth: 0, flex: 1 }}>
                        <Stack direction="row" spacing={0.7} alignItems="center">
                          <Chip label={index + 1} size="small" sx={{ height: 20, bgcolor: '#e53935', color: '#fff', fontWeight: 900 }} />
                          <Typography sx={{ fontWeight: 900, color: '#17212b', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {place.name}
                          </Typography>
                        </Stack>
                        <Stack direction="row" spacing={0.5} alignItems="center" sx={{ color: '#657483', mt: 0.25 }}>
                          <LocationOnIcon sx={{ fontSize: 16, color: '#e53935' }} />
                          <Typography sx={{ fontSize: 13, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {place.location || 'Lebanon'}
                          </Typography>
                        </Stack>
                        <Typography sx={{ color: '#8a98a6', mt: 0.4, fontSize: 12, fontWeight: 700 }}>
                          {place.distance != null ? `${place.distance.toFixed(1)} km away` : place.position ? 'Location found' : 'Open in Google Maps'}
                        </Typography>
                      </Box>
                      <Tooltip title="Open in Google Maps">
                        <IconButton
                          component="a"
                          href={getTrainerMapsUrl(place.trainer)}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={(event) => event.stopPropagation()}
                          size="small"
                        >
                          <OpenInNewIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                    </Stack>
                  </Paper>
                );
              })}
            </Stack>
          </Box>

          <Box sx={{ position: 'relative', minHeight: { xs: 420, md: 620 }, bgcolor: '#e8edf2' }}>
            {googleMapsApiKey ? (
              <>
                <Box ref={mapNodeRef} sx={{ position: 'absolute', inset: 0 }} />
                {mapStatus === 'loading' && (
                  <Box sx={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', bgcolor: 'rgba(255,255,255,0.76)' }}>
                    <Stack spacing={1.2} alignItems="center">
                      <CircularProgress sx={{ color: '#e53935' }} />
                      <Typography sx={{ color: '#657483', fontWeight: 800 }}>Loading Google Maps</Typography>
                    </Stack>
                  </Box>
                )}
              </>
            ) : (
              <Box sx={{ height: '100%', minHeight: 420, display: 'flex', alignItems: 'center', justifyContent: 'center', p: 3 }}>
                <Paper elevation={0} sx={{ maxWidth: 520, textAlign: 'center', p: { xs: 3, md: 4 }, borderRadius: 2, border: '1px solid #d7e0e8' }}>
                  <PersonPinCircleOutlinedIcon sx={{ fontSize: 58, color: '#e53935', mb: 1 }} />
                  <Typography sx={{ fontSize: 24, fontWeight: 900, color: '#17212b', mb: 1 }}>
                    Interactive map needs an API key
                  </Typography>
                  <Typography sx={{ color: '#657483', lineHeight: 1.7 }}>
                    You can still open each trainer in Google Maps from the list. To render pins inside LetsTrain, configure a Google Maps JavaScript API key.
                  </Typography>
                  <Divider sx={{ my: 2.5 }} />
                  <Typography sx={{ color: '#34404b', fontWeight: 800 }}>
                    frontend/.env
                  </Typography>
                  <Typography component="code" sx={{ display: 'block', mt: 0.7, color: '#e53935', fontWeight: 800 }}>
                    REACT_APP_GOOGLE_MAPS_API_KEY=your_key_here
                  </Typography>
                </Paper>
              </Box>
            )}
          </Box>
        </Box>
      </DialogContent>
    </Dialog>
  );
};

export default TrainerMapDialog;
