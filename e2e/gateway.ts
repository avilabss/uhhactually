import { createServer } from 'node:http';

/**
 * Stands in for Vercel's AI Gateway, so the browser tests are free and always get the same answer.
 * What it says depends on words in the claim.
 */
const answers = [
	{ when: 'miss my grandmother', kind: 'sincere', correction: 'Uhh, actually, no notes.' },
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
		// A picture is always this chat.
		const chat = prompt.includes('image/jpeg') && [
			{ mine: true, person: 0, text: 'Where are you all? The film starts at 8' },
			{ mine: false, person: 1, text: 'Mike is leaving now' },
			{ mine: false, person: 1, text: 'Call {2} on ███' },
			{ mine: false, person: 2, text: 'I’m five minutes away' }
		];
		const { kind, correction } = answers.find(({ when }) => prompt.includes(when))!;
		const text = JSON.stringify({
			...(chat && { people: [{ person: 1, names: ['Mike'] }], chat }),
			kind,
			expert: 'The Physicist',
			correction,
			mood: 'bored',
			otherMood: 'outraged'
		});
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
