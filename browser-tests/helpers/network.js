// Matches every external (https:) request so tests can stub it.
// Don't use the glob "https://**" instead: Playwright resolves it as a URL, which appends a
// trailing slash, so it only matches URLs that end in "/". Google Fonts then loads for real,
// and layout depends on when the font arrives.
export const externalRequests = (url) => url.protocol === "https:";
