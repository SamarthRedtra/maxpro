import type {Bilingual} from './marketing-content';

/** Stock photos on the public website. Approved by the owner on 2026-12-17; details in public/site/README.md. */
type SitePhoto = {src: string; alt: Bilingual; author: string; license: keyof typeof photoLicenses; source: string};

export const photoLicenses = {
  'CC BY 4.0': 'https://creativecommons.org/licenses/by/4.0/',
  'CC BY 2.0': 'https://creativecommons.org/licenses/by/2.0/',
  'CC0 1.0': 'https://creativecommons.org/publicdomain/zero/1.0/',
} as const;

export const sitePhotos = {
  hero: {src: '/site/hero.webp', alt: ['West Bay skyline, Doha', 'أفق الخليج الغربي، الدوحة'], author: 'P. Hughes', license: 'CC BY 4.0', source: 'https://commons.wikimedia.org/wiki/File:Doha_-_West_Bay_Skyline_04.jpg'},
  owner: {src: '/site/owner.webp', alt: ['Front garden of a modern villa', 'حديقة أمامية لفيلا حديثة'], author: 'rawpixel', license: 'CC0 1.0', source: 'https://www.rawpixel.com/image/6043060/photo-image-public-domain-plant-house'},
  broker: {src: '/site/broker.webp', alt: ['A person working at a desk by a window', 'شخص يعمل على مكتب بجوار نافذة'], author: 'rawpixel', license: 'CC0 1.0', source: 'https://www.rawpixel.com/image/5928254/photo-image-background-public-domain-person'},
  manager: {src: '/site/manager.webp', alt: ['A team meeting around a table', 'اجتماع فريق حول طاولة'], author: 'Startup Stock Photos', license: 'CC0 1.0', source: 'https://stocksnap.io/photo/team-meeting-VQXYE2ZEHC'},
  marketing: {src: '/site/marketing.webp', alt: ['A bright living room ready to be photographed', 'غرفة معيشة مضيئة جاهزة للتصوير'], author: 'rawpixel', license: 'CC0 1.0', source: 'https://www.rawpixel.com/image/5924880/photo-image-public-domain-living-room'},
  closing: {src: '/site/closing.webp', alt: ['Kitchen and dining area of a modern home', 'مطبخ ومساحة طعام في منزل حديث'], author: 'Shixart1985', license: 'CC BY 2.0', source: 'https://commons.wikimedia.org/wiki/File:Modern_kitchen_and_dining_area_with_stylish_furnishings_and_natural_light_in_a_contemporary_home_setting.jpg'},
  properties: {src: '/site/properties.webp', alt: ['West Bay skyline seen across the water, Doha', 'أفق الخليج الغربي عبر الماء، الدوحة'], author: 'P. Hughes', license: 'CC BY 4.0', source: 'https://commons.wikimedia.org/wiki/File:Doha_-_West_Bay_Skyline_03.jpg'},
  agencies: {src: '/site/agencies.webp', alt: ['Doha skyline at night', 'أفق الدوحة ليلًا'], author: 'stil_epsilon', license: 'CC BY 2.0', source: 'https://commons.wikimedia.org/wiki/File:Doha_skyline_at_night.jpg'},
} as const satisfies Record<string, SitePhoto>;
