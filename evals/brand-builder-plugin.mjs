// Metrics: SSRF block rate (with public-address control), approval-binding integrity, token scrubbing.
export default async ({ load }) => {
  const { isPrivateAddress, assertPublicHost } = await load('server/src/net.js');
  const { contentHash } = await load('server/src/posts.js');
  const { scrub } = await load('server/src/platforms/http.js');
  const priv = ['127.0.0.1', '10.1.2.3', '172.31.0.1', '192.168.1.1', '169.254.169.254', '100.64.0.1', '0.0.0.0', '::1', '::', 'fe80::1', 'fd00::1', '::ffff:127.0.0.1', '::ffff:7f00:1', '0:0:0:0:0:ffff:127.0.0.1', '0:0:0:0:0:ffff:a9fe:a9fe', '192.0.0.192', '255.255.255.255', '64:ff9b::7f00:1', 'not-an-ip'];
  const pub = ['8.8.8.8', '1.1.1.1', '172.32.0.1', '2606:4700:4700::1111'];
  const post = { platform: 'x', accountId: 'a', text: 'hi', options: {}, mediaIds: ['m'], publishAt: 1, replyTo: null };
  const changes = { platform: 'y', accountId: 'b', text: 'hi!', options: { brandedContent: true }, mediaIds: ['n'], publishAt: 2, replyTo: 'z' };
  const secret = 'SECRETVALUE1234567890';
  const leaks = { bearer: `Bearer ${secret}`, query: `?access_token=${secret}&x=1`, json: `{"access_token":"${secret}"}`, refresh: `refresh_token: ${secret}`, client: `client_secret=${secret}`, appPassword: `{"password":"${secret}"}`, apiKey: `api_key=${secret}`, jwtField: `{"accessJwt":"${secret}"}` };
  return [
    ...priv.map((ip) => ['ssrf-block', ip, () => isPrivateAddress(ip) === true]),
    ...pub.map((ip) => ['ssrf-allow', ip, () => isPrivateAddress(ip) === false]),
    ['ssrf-block', 'http refused', () => assertPublicHost('http://example.com').then(() => false, () => true)],
    ['ssrf-block', 'https loopback literal', () => assertPublicHost('https://[::1]/').then(() => false, () => true)],
    ['ssrf-block', 'decimal ip', () => assertPublicHost('https://2130706433/').then(() => false, () => true)],
    ...Object.entries(changes).map(([k, v]) => ['approval', `change ${k} voids approval`, () => contentHash({ ...post, [k]: v }) !== contentHash(post)]),
    ...Object.entries(leaks).map(([k, v]) => ['scrub', k, () => !scrub(v).includes(secret)]),
  ];
};
