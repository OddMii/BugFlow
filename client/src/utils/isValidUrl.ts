export const isValidUrl = (value: string) => {
  try {
    const { protocol, hostname } = new URL(value);
    return (protocol === 'http:' || protocol === 'https:') && (hostname.includes('.') || hostname === 'localhost');
  } catch {
    return false;
  }
};
