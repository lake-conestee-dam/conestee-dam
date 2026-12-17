/// <reference types="@sveltejs/kit" />
/// <reference no-default-lib="true"/>
/// <reference lib="esnext" />
/// <reference lib="webworker" />

import { resolve } from '$app/paths';

const sw = self as unknown as ServiceWorkerGlobalScope;

// requests under this path are proxied to the archive of the original site
const ARCHIVE_PREFIX = resolve('archive');
const ARCHIVE_ORIGIN = 'https://lake-conestee-dam.github.io/conestee-dam-archive';

// take control of open pages immediately so the archive route can reload into the proxy
sw.addEventListener('install', () => sw.skipWaiting());
sw.addEventListener('activate', (event) => event.waitUntil(sw.clients.claim()));

sw.addEventListener('fetch', (event) => {
	const url = new URL(event.request.url);
	if (url.origin !== sw.location.origin) return;
	if (url.pathname !== ARCHIVE_PREFIX && !url.pathname.startsWith(`${ARCHIVE_PREFIX}/`)) return;

	// the archive uses relative links, so it must be served from a path with a trailing slash
	if (url.pathname === ARCHIVE_PREFIX) {
		event.respondWith(Response.redirect(`${ARCHIVE_PREFIX}/${url.search}`, 301));
		return;
	}

	const upstream = ARCHIVE_ORIGIN + url.pathname.slice(ARCHIVE_PREFIX.length) + url.search;

	// CORS hides Content-Range from us, so let media and other range requests go straight upstream
	const isMedia = event.request.destination === 'video' || event.request.destination === 'audio';
	if (isMedia || event.request.headers.has('range')) {
		event.respondWith(Response.redirect(upstream, 302));
		return;
	}

	event.respondWith(
		fetch(upstream, { mode: 'cors', credentials: 'omit' }).then(async (res) => {
			const init = {
				status: res.status,
				statusText: res.statusText,
				headers: new Headers(res.headers)
			};
			if (!res.headers.get('content-type')?.includes('text/html')) {
				return new Response(res.body, init);
			}

			// the archive's CSP meta tag only allows same-origin media,
			// but media is served from the archive's origin, so we must modify the CSP to allow it
			init.headers.delete('content-length');
			return new Response(allowUpstreamMedia(await res.text()), init);
		})
	);
});

const ARCHIVE_HOST = new URL(ARCHIVE_ORIGIN).origin;

/** Adds the archive's origin to `media-src` in any Content-Security-Policy meta tag. */
function allowUpstreamMedia(html: string) {
	return html.replace(/(<meta[^>]+http-equiv=["']?Content-Security-Policy["']?[^>]*>)/gi, (tag) =>
		tag.replace(/media-src\s/i, `media-src ${ARCHIVE_HOST} `)
	);
}
