import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  transpilePackages: ['@api-universe/curriculum', '@api-universe/design-tokens'],
};

export default nextConfig;
