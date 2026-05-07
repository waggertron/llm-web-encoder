/** @type {import('next').NextConfig} */
const nextConfig = {
  transpilePackages: ['@llm-web-encoder/core'],
  serverExternalPackages: ['playwright', 'playwright-core', 'pixelmatch', 'pngjs'],
  webpack: (config) => {
    config.externals = [
      ...(Array.isArray(config.externals) ? config.externals : config.externals ? [config.externals] : []),
      'playwright',
      'playwright-core',
      'pixelmatch',
      'pngjs',
    ];
    return config;
  },
};

module.exports = nextConfig;
