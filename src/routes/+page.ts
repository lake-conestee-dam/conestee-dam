import { browser } from '$app/env';
import { resolve } from '$app/paths';
import { redirect } from '@sveltejs/kit';
import type { PageLoad } from './$types';

// Kiosk QR codes link to the home page as /?qr=N. Send each to its corresponding page.
const qrDestinations: Record<string, string> = {
	// qr=1 → home page (no redirect needed).
	'2': resolve('/timeline'),
	'3': resolve('/story/pollution')
};

export const load: PageLoad = ({ url }) => {
	// During the build there is no visitor, so skip it (and avoid the prerender error).
	if (!browser) return;

	const qr = url.searchParams.get('qr');
	const destination = qr ? qrDestinations[qr] : undefined;
	if (destination) redirect(307, destination);
};
