/** @type {import('next').NextConfig} */
const nextConfig = {
  transpilePackages: ['@react-three/fiber', '@react-three/drei', 'three'],
  agentRules: false,
  experimental: {
    agentUpgrade: false,
  },
  // Next 16.5 / React 19.3 expose ViewTransition without an experimental flag.
};

module.exports = nextConfig;
