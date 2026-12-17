import path from 'node:path';
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'prompt',
     includeAssets: ['icons/internshq-home-192.png', 'icons/internshq-home-512.png'],
      manifest: {
        name: 'InternHub — Your Complete Internship Companion',
        short_name: 'InternHub',
        description:
          'Centralized offline-first PWA for SIWES and internship students to manage logbooks, attendance, tasks, supervisors, documents, and AI-assisted reports.',
        theme_color: '#163F9E',
        background_color: '#F5F7FC',
        display: 'standalone',
        orientation: 'portrait-primary',
        scope: '/',
        start_url: '/',
        categories: ['education', 'productivity'],
       icons: [
          {
            src: '/icons/internshq-home-192.png',
            sizes: '192x192',
            type: 'image/png',
            purpose: 'any maskable',
          },
          {
            src: '/icons/internshq-home-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any maskable',
          },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
        navigateFallback: '/index.html',
        navigateFallbackDenylist: [/^\/auth\/callback/],
        cleanupOutdatedCaches: true,
        clientsClaim: true,
        runtimeCaching: [
          {
            // Never cache authenticated Supabase REST, Auth, Edge Function, or Storage responses
            // in the shared Service Worker CacheStorage; student data lives in user-scoped IndexedDB.
            urlPattern: ({ url }) =>
              url.hostname.endsWith('.supabase.co') ||
              url.pathname.startsWith('/functions/v1/') ||
              url.pathname.startsWith('/rest/v1/') ||
              url.pathname.startsWith('/storage/v1/'),
            handler: 'NetworkOnly',
          },
        ],
      },
      devOptions: {
        enabled: false,
      },
    }),
  ],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  test: {
    environment: 'jsdom',
    globals: true,
    include: ['src/tests/**/*.test.ts'],
  },
});
