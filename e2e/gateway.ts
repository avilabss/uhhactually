import { createServer } from 'node:http';

/**
 * Stands in for Vercel's AI Gateway, so the browser tests are free and always get the same answer.
 * What it says depends on words in the claim.
 */
const answers = [
	{ when: 'miss my grandmother', kind: 'sincere', correction: 'Uhh, actually, no notes.' },
	{
		when: 'Uhh, actually',
		kind: 'joke',
		correction: 'Uhh, actually, that correction was missing a footnote.'
	},
	{ when: '', kind: 'joke', correction: 'Uhh, actually, minutes are not a distance.' }
];

createServer((request, response) => {
	let body = '';
	request.on('data', (chunk) => (body += chunk));
	request.on('end', () => {
		response.setHeader('content-type', 'application/json');
		// Playwright waits for this before it starts.
		if (request.method === 'GET') return response.end('{}');
		const prompt = JSON.stringify(
			JSON.parse(body).prompt.filter((message: { role: string }) => message.role === 'user')
		);
		if (prompt.includes('break the expert')) {
			response.statusCode = 400;
			return response.end('{"error":{"message":"No.","type":"invalid_request_error"}}');
		}
		const { kind, correction } = answers.find(({ when }) => prompt.includes(when))!;
		const text = JSON.stringify({ kind, expert: 'The Physicist', correction });
		response.end(
			JSON.stringify({
				content: [{ type: 'text', text }],
				finishReason: { unified: 'stop', raw: 'end_turn' },
				usage: { inputTokens: { total: 1 }, outputTokens: { total: 1 } },
				warnings: []
			})
		);
	});
}).listen(4174);
