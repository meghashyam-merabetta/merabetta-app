// Keep source artwork intact; generate smaller runtime assets with transparency.
const fs = require('node:fs');
const path = require('node:path');
const Jimp = require('jimp-compact');
const root = path.join(__dirname, '..', 'assets', 'images');
const output = path.join(root, 'optimized');

(async () => {
  fs.mkdirSync(output, { recursive: true });
  let before = 0;
  let after = 0;
  for (const name of fs.readdirSync(root).filter(name => name.endsWith('.png') && name !== 'app-icon.png')) {
    const source = path.join(root, name);
    const target = path.join(output, name);
    const image = await Jimp.read(source);
    const max = name === 'merabetta-logo.png' ? 360 : name === 'website-hero.png' ? 800 : 600;
    if (Math.max(image.bitmap.width, image.bitmap.height) > max) image.scaleToFit(max, max);
    await image.deflateLevel(9).writeAsync(target);
    before += fs.statSync(source).size;
    after += fs.statSync(target).size;
  }
  console.log(JSON.stringify({ beforeBytes: before, afterBytes: after, savedPercent: Math.round((1 - after / before) * 100) }));
})().catch(error => { console.error(error); process.exitCode = 1; });
