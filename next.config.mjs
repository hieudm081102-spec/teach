/** @type {import('next').NextConfig} */
const nextConfig = {
  allowedDevOrigins: ["192.168.1.7"],
  experimental: {
    agentFeedback: true,
  },
};

export default nextConfig;