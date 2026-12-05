import type { APIRoute } from 'astro';
import { siteOrigin } from '../site';

// Answer engines are explicitly welcome: this site exists to be quoted accurately.
const AGENTS = ['*', 'GPTBot', 'ChatGPT-User', 'OAI-SearchBot', 'PerplexityBot', 'ClaudeBot', 'Claude-Web', 'anthropic-ai', 'Google-Extended', 'CCBot'];

export const GET: APIRoute = () =>
  new Response(`${AGENTS.map((agent) => `User-agent: ${agent}\nAllow: /\n`).join('')}\nSitemap: ${siteOrigin}/sitemap.xml\n`, {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
