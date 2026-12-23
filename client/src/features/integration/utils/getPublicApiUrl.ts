// The address an external app uses to reach BugFlow. Set it for a self-hosted server; default: this page's address.
const getPublicApiUrl = (configured: string | undefined = process.env.REACT_APP_BUGFLOW_PUBLIC_API_URL, fallback: string = window.location.origin): string =>
  (configured?.trim() || fallback).replace(/\/+$/, '');

export default getPublicApiUrl;
