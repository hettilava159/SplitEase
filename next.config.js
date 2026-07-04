/** @type {import('next').NextConfig} */
const nextConfig = {
  // Lets you open the dev server from another device on your LAN
  // (e.g. http://192.168.x.x:3000) without Next.js blocking the request.
  allowedDevOrigins: ["192.168.56.1", "localhost", "127.0.0.1"],
};
module.exports = nextConfig;
