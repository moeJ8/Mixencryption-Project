export const PAYLOAD_SIZE_OPTIONS = [
  { label: '1 KB', bytes: 1024 },
  { label: '10 KB', bytes: 10 * 1024 },
  { label: '100 KB', bytes: 100 * 1024 },
  { label: '500 KB', bytes: 500 * 1024 },
  { label: '1 MB', bytes: 1024 * 1024 },
  { label: '5 MB', bytes: 5 * 1024 * 1024 },
];

export function getPayloadSizeBytes(label) {
  const match = PAYLOAD_SIZE_OPTIONS.find((item) => item.label === label);
  return match?.bytes ?? 1024;
}