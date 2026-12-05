export interface StormCaptureSample {
  capturedAt: string;
  alertId: string;
  [key: string]: unknown;
}

export interface StormCaptureApi {
  record(sample: StormCaptureSample): boolean;
  rows(): StormCaptureSample[];
  summary(): { count: number; capturedAlertIds: string[] };
  csv(): string;
  downloadCsv(): boolean;
  clear(): void;
}

export function createStormCapture(maxRows?: number): StormCaptureApi;
export function selectNearestAirportStation(features?: Array<{ properties?: { stationIdentifier?: string; name?: string } }>): {
  stationId: string;
  stationName: string;
  stationType: 'airport_station' | 'nearest_nws_station_fallback';
} | null;
