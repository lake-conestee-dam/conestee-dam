import { building } from '$app/env';
import { resolve } from '$app/paths';
import { redirect } from '@sveltejs/kit';
import type { PageLoad } from './$types';

/**
 * Maps QR code identifiers to their corresponding page routes.
 * These QR code identifiers are used in the physical kiosks located near Lake Conestee Dam.
 * **The QR codes SHOULD NOT be modified.**
 */
const qrDestinations: Record<string, string> = {
	'1': resolve(''),
	'2': resolve('timeline/'),
	'3': resolve('story/pollution/')
};

export const load: PageLoad = ({ url }) => {
	// During the build there is no visitor, so skip it (and avoid the prerender error).
	if (building) return;

	const qr = url.searchParams.get('qr');
	const destination = qr ? qrDestinations[qr] : undefined;
	if (destination) redirect(307, destination);
};
