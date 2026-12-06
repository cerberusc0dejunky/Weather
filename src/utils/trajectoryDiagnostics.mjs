const VECTOR_TRACKED_EVENTS = [
  'Tornado Warning',
  'Severe Thunderstorm Warning',
  'Special Marine Warning',
];

const NON_TRACKING_UPDATE_TEXT = /\b(?:MOVED OUT OF|HAS EXPIRED|EXPIRED|PREVIOUSLY IN EFFECT|NO LONGER IN EFFECT|CANCELLED|CANCELED)\b/i;

/**
 * @param {string} eventName
 * @param {string} fullText
 */
export function shouldLogMissingTrajectoryWarning(eventName, fullText) {
  const isVectorTrackedEvent = VECTOR_TRACKED_EVENTS.some((event) =>
    eventName.toLowerCase().includes(event.toLowerCase())
  );

  return isVectorTrackedEvent && !NON_TRACKING_UPDATE_TEXT.test(fullText);
}
