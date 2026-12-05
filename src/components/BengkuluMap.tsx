import React, { useCallback } from 'react';
import {
  AdvancedMarker,
  APILoadingStatus,
  InfoWindow,
  Map as GoogleMap,
  MapMouseEvent,
  Pin,
  useAdvancedMarkerRef,
  useApiIsLoaded,
  useApiLoadingStatus,
} from '@vis.gl/react-google-maps';
import { LatLng, MapPinCategory, ServiceTicket } from '../types/siperhub';
import { BENGKULU_CENTER } from '../data/bengkuluData';
import { MapPin, Navigation } from 'lucide-react';

const PIN_STYLE_MAP: Record<
  MapPinCategory,
  { background: string; borderColor: string; glyphColor: string; label: string }
> = {
  rusak: {
    background: '#DC2626',
    borderColor: '#991B1B',
    glyphColor: '#FFFFFF',
    label: 'Rusak',
  },
  usulan: {
    background: '#EAB308',
    borderColor: '#A16207',
    glyphColor: '#0B1F3A',
    label: 'Usulan Baru',
  },
  selesai: {
    background: '#16A34A',
    borderColor: '#166534',
    glyphColor: '#FFFFFF',
    label: 'Selesai',
  },
};

interface MonitoringMarkerProps {
  ticket: ServiceTicket;
  isSelected: boolean;
  onSelect: (ticket: ServiceTicket) => void;
  onClose: () => void;
  onInspectTicket?: (ticket: ServiceTicket) => void;
}

const MonitoringMarker: React.FC<MonitoringMarkerProps> = ({
  ticket,
  isSelected,
  onSelect,
  onClose,
  onInspectTicket,
}) => {
  const [markerRef, markerEl] = useAdvancedMarkerRef();
  const style = PIN_STYLE_MAP[ticket.pinCategory];

  return (
    <>
      <AdvancedMarker
        ref={markerRef}
        position={ticket.coordinates}
        title={`${ticket.id} — ${ticket.title}`}
        onClick={() => onSelect(ticket)}
      >
        <Pin
          background={style.background}
          borderColor={style.borderColor}
          glyphColor={style.glyphColor}
          scale={isSelected ? 1.25 : 1.0}
        />
      </AdvancedMarker>

      {isSelected && markerEl && (
        <InfoWindow anchor={markerEl} onCloseClick={onClose} maxWidth={270}>
          <div className="p-1 text-slate-900 font-sans">
            <div className="flex items-center justify-between gap-2 text-[11px] font-mono text-slate-500 mb-1">
              <span>{ticket.id}</span>
              <span>·</span>
              <span
                className={
                  ticket.pinCategory === 'rusak'
                    ? 'text-red-700 font-semibold'
                    : ticket.pinCategory === 'usulan'
                    ? 'text-amber-700 font-semibold'
                    : 'text-emerald-700 font-semibold'
                }
              >
                {style.label}
              </span>
            </div>
            <p className="text-xs font-semibold text-slate-900 leading-snug mb-1">
              {ticket.title}
            </p>
            <p className="text-[11px] text-slate-600 leading-relaxed mb-2">
              {ticket.address}, {ticket.district}
            </p>
            <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-slate-100 text-[11px]">
              <span className="text-slate-500">Tahap: {ticket.stage}</span>
              {onInspectTicket && (
                <button
                  type="button"
                  onClick={() => onInspectTicket(ticket)}
                  className="font-semibold text-[#0B1F3A] hover:underline whitespace-nowrap"
                >
                  Detail Tiket
                </button>
              )}
            </div>
          </div>
        </InfoWindow>
      )}
    </>
  );
};

interface BengkuluMapProps {
  mode: 'monitoring' | 'picker';
  tickets?: ServiceTicket[];
  selectedTicketId?: string | null;
  onSelectTicket?: (ticket: ServiceTicket | null) => void;
  onInspectTicket?: (ticket: ServiceTicket) => void;
  pickedLocation?: LatLng;
  onPickLocation?: (coords: LatLng) => void;
  heightClass?: string;
  zoom?: number;
}

export const BengkuluMap: React.FC<BengkuluMapProps> = ({
  mode,
  tickets = [],
  selectedTicketId = null,
  onSelectTicket,
  onInspectTicket,
  pickedLocation = BENGKULU_CENTER,
  onPickLocation,
  heightClass = 'h-[420px]',
  zoom = 13,
}) => {
  const isLoaded = useApiIsLoaded();
  const loadingStatus = useApiLoadingStatus();

  const handleMapClick = useCallback(
    (ev: MapMouseEvent) => {
      if (mode === 'picker' && onPickLocation && ev.detail.latLng) {
        onPickLocation({
          lat: Number(ev.detail.latLng.lat.toFixed(6)),
          lng: Number(ev.detail.latLng.lng.toFixed(6)),
        });
      }
    },
    [mode, onPickLocation]
  );

  if (
    loadingStatus === APILoadingStatus.FAILED ||
    loadingStatus === APILoadingStatus.AUTH_FAILURE
  ) {
    return (
      <div
        className={`w-full ${heightClass} rounded-xl border border-slate-200 bg-slate-100 flex flex-col items-center justify-center p-6 text-center`}
      >
        <MapPin className="w-7 h-7 text-[#0B1F3A] mb-2" />
        <p className="text-sm font-semibold text-slate-900">
          Peta Kota Bengkulu belum dapat dimuat
        </p>
        <p className="text-xs text-slate-600 mt-1 max-w-sm">
          Periksa koneksi jaringan atau status kunci API Google Maps Platform untuk menampilkan lapisan peta interaktif.
        </p>
      </div>
    );
  }

  return (
    <div className={`relative w-full ${heightClass} rounded-xl overflow-hidden border border-slate-200 bg-slate-100`}>
      {!isLoaded && (
        <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-slate-50 text-slate-600">
          <Navigation className="w-5 h-5 animate-spin text-[#0B1F3A] mb-2" />
          <span className="text-xs font-medium">Memuat Peta Kota Bengkulu...</span>
        </div>
      )}

      <GoogleMap
        mapId="DEMO_MAP_ID"
        internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
        defaultCenter={mode === 'picker' ? pickedLocation : BENGKULU_CENTER}
        defaultZoom={zoom}
        gestureHandling="greedy"
        disableDefaultUI={false}
        streetViewControl={false}
        mapTypeControl={false}
        onClick={handleMapClick}
        style={{ width: '100%', height: '100%' }}
      >
        {mode === 'monitoring' &&
          tickets.map((ticket) => (
            <MonitoringMarker
              key={ticket.id}
              ticket={ticket}
              isSelected={selectedTicketId === ticket.id}
              onSelect={(t) => onSelectTicket?.(t)}
              onClose={() => onSelectTicket?.(null)}
              onInspectTicket={onInspectTicket}
            />
          ))}

        {mode === 'picker' && (
          <AdvancedMarker
            position={pickedLocation}
            title="Lokasi Pin Pilihan Anda"
          >
            <Pin
              background="#EAB308"
              borderColor="#0B1F3A"
              glyphColor="#0B1F3A"
              scale={1.25}
            />
          </AdvancedMarker>
        )}
      </GoogleMap>

      {mode === 'picker' && (
        <div className="pointer-events-none absolute bottom-2.5 left-2.5 right-2.5 flex items-center justify-between gap-2 rounded-lg bg-[#0B1F3A]/90 px-3 py-2 text-white backdrop-blur-sm">
          <span className="text-[11px] font-medium truncate">
            Ketuk peta untuk memindahkan pin lokasi
          </span>
          <span className="font-mono text-[11px] text-amber-300 tabular-nums shrink-0">
            {pickedLocation.lat.toFixed(5)}, {pickedLocation.lng.toFixed(5)}
          </span>
        </div>
      )}
    </div>
  );
};
