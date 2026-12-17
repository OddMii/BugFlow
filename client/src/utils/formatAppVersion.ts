// The version is injected at build time from package.json (see .env); it is missing when the
// app is not started through npm.
const formatAppVersion = (version: string | undefined) => (version ? `v${version}` : '');

export default formatAppVersion;
