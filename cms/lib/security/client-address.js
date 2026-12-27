'use strict';

const ipaddr = require('ipaddr.js');

const forwardingHeaders = ['forwarded', 'x-forwarded-for', 'x-forwarded-proto', 'x-forwarded-host', 'x-forwarded-port', 'x-real-ip', 'cf-connecting-ip'];

function address(value) {
  if (typeof value !== 'string' || value.length > 80) return undefined;
  try {
    return ipaddr.process(value.trim());
  } catch {
    return undefined;
  }
}

function clientAddressResolver(trustProxy, cidrs, railwayHost) {
  if (trustProxy && !cidrs.length) throw new Error('TRUST_PROXY requer TRUSTED_PROXY_CIDRS com as redes do proxy.');
  const networks = trustProxy ? cidrs.map((cidr) => ipaddr.parseCIDR(cidr)) : [];
  const trusted = (ip) => ip && networks.some(([network, bits]) => ip.kind() === network.kind() && ip.match(network, bits));

  return (request) => {
    const peer = address(request.socket.remoteAddress);
    // This mode relies on an isolated Railway environment and HTTPS edge-only ingress.
    const railwayClient = railwayHost && request.headers.host === railwayHost &&
      request.headers['x-forwarded-proto'] === 'https' && request.headers['x-railway-request-id'] &&
      address(request.headers['x-real-ip']);
    const canForward = Boolean(railwayClient) || trusted(peer);
    let client = railwayClient || peer;
    let protocol = railwayClient ? 'https' : undefined;
    if (canForward && !railwayClient) {
      const source = request.headers['x-forwarded-for'];
      const chain = typeof source === 'string' && source.length <= 512 ? source.split(',').map(address) : [];
      if (chain.length <= 12 && chain.every(Boolean)) {
        client = chain.reverse().find((ip) => !trusted(ip)) ?? peer;
      }
      const forwardedProtocol = request.headers['x-forwarded-proto'];
      if (typeof forwardedProtocol === 'string') protocol = forwardedProtocol.split(',').at(-1).trim();
    }

    for (const header of forwardingHeaders) delete request.headers[header];
    if (canForward && client) {
      request.headers['x-forwarded-for'] = client.toString();
      if (protocol === 'https' || protocol === 'http') request.headers['x-forwarded-proto'] = protocol;
    }

    if (!client) return 'unknown';
    if (client.kind() === 'ipv6') return client.toNormalizedString().split(':').slice(0, 4).join(':') + '::/64';
    return client.toString();
  };
}

module.exports = { clientAddressResolver };
