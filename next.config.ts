import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  // Não gerar AGENTS.md na pasta do projeto ao rodar `next dev`
  agentRules: false,
};

export default nextConfig;
