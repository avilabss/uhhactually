/**
 * Roughly where and when a request comes from, so a joke can be about cricket or about being up at
 * two. Vercel adds these headers from the address; elsewhere there are none, and the joke does
 * without.
 */
export function whereabouts(headers: Headers, now = new Date()) {
	const timeZone = headers.get('x-vercel-ip-timezone');
	return {
		country: headers.get('x-vercel-ip-country') ?? undefined,
		time: timeZone
			? now.toLocaleString('en-GB', {
					timeZone,
					weekday: 'long',
					hour: '2-digit',
					minute: '2-digit'
				})
			: undefined
	};
}
