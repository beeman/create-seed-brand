import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { Resvg } from '@resvg/resvg-js'

const TWEMOJI_SVG_URL = 'https://raw.githubusercontent.com/twitter/twemoji/master/assets/svg/1f331.svg'
const OUTPUT_DIR = 'assets'

const variants = [
  { name: 'avatar-seedling-padded', size: 1024, paddingRatio: 0.18 },
  { name: 'avatar-seedling-padded-400', size: 400, paddingRatio: 0.18 },
]

function buildComposedSvg(twemojiSvg, size, paddingRatio) {
  const contentSize = Math.round(size * (1 - paddingRatio * 2))
  const offset = Math.round((size - contentSize) / 2)
  const encoded = Buffer.from(twemojiSvg).toString('base64')

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" xmlns="http://www.w3.org/2000/svg">
  <rect width="100%" height="100%" fill="transparent"/>
  <image href="data:image/svg+xml;base64,${encoded}" x="${offset}" y="${offset}" width="${contentSize}" height="${contentSize}"/>
</svg>`
}

async function main() {
  await mkdir(OUTPUT_DIR, { recursive: true })

  const response = await fetch(TWEMOJI_SVG_URL)
  if (!response.ok) {
    throw new Error(`Failed to fetch Twemoji SVG: ${response.status} ${response.statusText}`)
  }

  const twemojiSvg = await response.text()

  for (const variant of variants) {
    const svg = buildComposedSvg(twemojiSvg, variant.size, variant.paddingRatio)
    const svgPath = join(OUTPUT_DIR, `${variant.name}.svg`)
    const pngPath = join(OUTPUT_DIR, `${variant.name}.png`)

    await writeFile(svgPath, svg, 'utf8')

    const png = new Resvg(svg, {
      fitTo: { mode: 'width', value: variant.size },
    })
      .render()
      .asPng()

    await writeFile(pngPath, png)
    console.log(`Created ${svgPath} and ${pngPath}`)
  }
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
