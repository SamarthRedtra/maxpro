import type {MetadataRoute} from 'next';
import {publicBrand} from '@/lib/marketing-content';

/** Home-screen icons for Android. `browser` keeps the site opening as a normal page. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: publicBrand.name,
    short_name: publicBrand.name,
    start_url: '/',
    display: 'browser',
    background_color: '#f4f8f6',
    theme_color: '#04211e',
    icons: [
      {src: publicBrand.icon, sizes: '192x192', type: 'image/png'},
      {src: '/icon.png', sizes: '512x512', type: 'image/png'},
    ],
  };
}
