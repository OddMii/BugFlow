export interface WebsiteLink {
  href: string;
  label: string;
}

const getWebsiteLink = (websiteUrl: string | undefined): WebsiteLink | undefined => {
  if (!websiteUrl) return undefined;
  try {
    const url = new URL(websiteUrl);
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return undefined;
    const label = `${url.host}${url.pathname === '/' ? '' : url.pathname}${url.search}`;
    return { href: url.href, label };
  } catch {
    return undefined;
  }
};

export default getWebsiteLink;
