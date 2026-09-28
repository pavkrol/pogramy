import type { FastifyRequest } from "fastify";

// Enough to tell a client from a proxy, not enough to identify a person (SR-DATA-02).
export const truncateIp = (ip: string): string => {
  const ipv4 = /^(?:::ffff:)?(\d{1,3}\.\d{1,3}\.\d{1,3})\.\d{1,3}$/.exec(ip);
  if (ipv4) {
    return `${ipv4[1]}.0`;
  }
  if (ip.includes(":")) {
    return `${ip.split(":").slice(0, 4).join(":")}::`;
  }
  return "unknown";
};

// Path only: query strings carry tokens (email verification, magic link).
export const serializeRequest = (request: FastifyRequest) => ({
  method: request.method,
  path: request.url.split("?")[0],
  host: request.host,
  clientIp: truncateIp(request.ip),
});
