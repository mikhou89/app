// Generates PWA icons, Android launcher sources and splash artwork from public/icons/logo.svg
import sharp from 'sharp';
import fs from 'node:fs';
const svg = fs.readFileSync('public/icons/logo.svg');
fs.mkdirSync('resources', { recursive: true });
for (const s of [48, 72, 96, 144, 192, 256, 384, 512]) await sharp(svg, { density: 300 }).resize(s, s).png().toFile(`public/icons/icon-${s}.png`);
await sharp(svg, { density: 300 }).resize(512, 512).png().toFile('public/icons/maskable-512.png');
await sharp(svg, { density: 300 }).resize(180, 180).png().toFile('public/icons/apple-touch-icon.png');
await sharp(svg, { density: 300 }).resize(32, 32).png().toFile('public/favicon.png');
// Capacitor assets sources
await sharp(svg, { density: 300 }).resize(1024, 1024).png().toFile('resources/icon.png');
// adaptive icon foreground (logo without background, padded to safe zone) + background colour
const fg = fs.readFileSync('public/icons/logo.svg', 'utf8').replace(/<rect[^>]*\/>/, '');
await sharp(Buffer.from(fg), { density: 300 }).resize(700, 700).extend({ top: 162, bottom: 162, left: 162, right: 162, background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toFile('resources/icon-foreground.png');
await sharp({ create: { width: 1024, height: 1024, channels: 4, background: '#184a33' } }).png().toFile('resources/icon-background.png');
// splash: logo + wordmark on forest background
const splash = `<svg xmlns="http://www.w3.org/2000/svg" width="2732" height="2732" viewBox="0 0 2732 2732">
<rect width="2732" height="2732" fill="#133a29"/>
<g transform="translate(1066 900) scale(1.17)">${fg.replace(/<\?xml[^>]*>/, '').replace(/<svg[^>]*>/, '').replace('</svg>', '')}</g>
<text x="1366" y="1720" text-anchor="middle" font-family="Georgia, serif" font-weight="700" font-size="190" fill="#faf7f0" letter-spacing="24">MIDA</text>
<text x="1366" y="1830" text-anchor="middle" font-family="sans-serif" font-size="64" fill="#aed1bb">ميدَة</text>
</svg>`;
await sharp(Buffer.from(splash)).png().toFile('resources/splash.png');
await sharp(Buffer.from(splash)).png().toFile('resources/splash-dark.png');
console.log('icons ok');
