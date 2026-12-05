const MAX_CAPTURE_ROWS = 50000;

const escapeCsvValue = (value) => {
  if (value === null || value === undefined) return '';
  const text = typeof value === 'object' ? JSON.stringify(value) : String(value);
  return /[",\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
};

export function selectNearestAirportStation(features = []) {
  const stations = features
    .map((feature) => feature?.properties)
    .filter((properties) => properties?.stationIdentifier);
  const airport = stations.find((properties) => /^[KPT][A-Z0-9]{3}$/.test(properties.stationIdentifier));
  const selected = airport || stations[0];
  if (!selected) return null;
  return {
    stationId: selected.stationIdentifier,
    stationName: selected.name || selected.stationIdentifier,
    stationType: airport ? 'airport_station' : 'nearest_nws_station_fallback',
  };
}

export function createStormCapture(maxRows = MAX_CAPTURE_ROWS) {
  const records = [];
  const seenSamples = new Set();

  return {
    record(sample) {
      if (!sample?.alertId || !sample?.capturedAt) return false;
      const minute = new Date(sample.capturedAt);
      if (Number.isNaN(minute.getTime())) return false;
      const key = `${sample.alertId}:${minute.toISOString().slice(0, 16)}`;
      if (seenSamples.has(key)) return false;

      seenSamples.add(key);
      records.push({ ...sample });
      if (records.length > maxRows) {
        const removed = records.shift();
        const removedMinute = new Date(removed.capturedAt).toISOString().slice(0, 16);
        seenSamples.delete(`${removed.alertId}:${removedMinute}`);
      }
      return true;
    },

    rows() {
      return records.map((record) => ({ ...record }));
    },

    summary() {
      return {
        count: records.length,
        capturedAlertIds: [...new Set(records.map((record) => record.alertId))],
      };
    },

    csv() {
      const columns = [...new Set(records.flatMap((record) => Object.keys(record)))];
      if (columns.length === 0) return '';
      const lines = [columns.map(escapeCsvValue).join(',')];
      records.forEach((record) => {
        lines.push(columns.map((column) => escapeCsvValue(record[column])).join(','));
      });
      return lines.join('\r\n');
    },

    downloadCsv() {
      const csvText = this.csv();
      if (!csvText || typeof document === 'undefined' || typeof URL === 'undefined') return false;
      const blob = new Blob([csvText], { type: 'text/csv;charset=utf-8' });
      const objectUrl = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = objectUrl;
      link.download = `daisy-storm-capture-${new Date().toISOString().replaceAll(':', '-')}.csv`;
      link.click();
      URL.revokeObjectURL(objectUrl);
      return true;
    },

    clear() {
      records.length = 0;
      seenSamples.clear();
    },
  };
}
