import { isIPv6 } from 'node:net';

/**
 * The part of an address that stands for one customer. A home gets at least a /64 of IPv6, so
 * counting whole addresses would hand everyone there 2^64 fresh limits.
 */
export function networkOf(address: string): string {
	if (!isIPv6(address) || address.includes('.')) return address;
	const [head, tail = ''] = address.split('::');
	const groups = head ? head.split(':') : [];
	const after = tail ? tail.split(':') : [];
	if (address.includes('::'))
		groups.push(...Array<string>(8 - groups.length - after.length).fill('0'), ...after);
	return groups
		.slice(0, 4)
		.map((group) => parseInt(group, 16).toString(16))
		.join(':');
}
