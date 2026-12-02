// M10: guidernas bilder. Databasen har haft hero_image sedan start (seeden sätter hero-1.jpg …
// hero-40.jpg), men inga filer fanns. Nu finns sex illustrationer, var och en i tre bredder som
// WebP: hero-<n>-480/800/1200.webp i src/assets/bilder. Originalen (2400 px JPEG, ~1 MB styck)
// ligger inte i repot. Så gjordes filerna:
//   magick hero-<n>.jpg -resize <bredd>x -strip -quality 75 hero-<n>-<bredd>.webp
//
// Filerna importeras i stället för att ligga i public/: då får de en hash i namnet och hamnar i
// /assets/, som nginx låter browsern cacha i ett år. ?no-inline: Vite lägger annars in filer under
// 4 kB som base64 i JS-bundlen, och de minsta bilderna är ~2 kB.
const files = import.meta.glob<string>('../assets/bilder/*.webp', {
  eager: true,
  query: '?no-inline',
  import: 'default',
})

export const WIDTHS = [480, 800, 1200] as const
const ILLUSTRATIONS = 6

const url = (n: number, width: number) => files[`../assets/bilder/hero-${n}-${width}.webp`]

// Proportionerna på alla bilderna (3:2). Står de på <img> som width och height reserverar browsern
// platsen innan bilden har kommit, och texten under hoppar inte ner (CLS).
export const HERO_WIDTH = 1200
export const HERO_HEIGHT = 800

// hero_image ur databasen → src och srcset. Guide nummer n får illustration ((n − 1) % 6) + 1,
// så att alla 40 guiderna har en bild utan att seeden eller befintliga databaser ändras.
// Okänt namn (eller inget) ger null, och då visas ingen bild.
export const heroImage = (name: string | null | undefined) => {
  const match = name?.match(/^hero-(\d+)\.jpg$/)
  if (!match) return null
  const n = ((Number(match[1]) - 1) % ILLUSTRATIONS) + 1
  if (!url(n, HERO_WIDTH)) return null
  return {
    src: url(n, 800),
    srcset: WIDTHS.map((w) => `${url(n, w)} ${w}w`).join(', '),
  }
}
