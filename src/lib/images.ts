/** Product and lifestyle photography (Unsplash). */
export function unsplash(id: string, w = 900) {
  return `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${w}&q=80`;
}

// Real bol.com products (checked live on 2026-12-09). Images are bol's own product photos.
export const BOL = {
  chair: { url: "https://www.bol.com/nl/nl/p/fauteuil-lounge-stoel-relaxfauteuil-stoel-walnoot-hout-voetenbank-chaise-longue-lounge-chair/9300000272541721/", image: "https://media.s-bol.com/npQG009q7gRR/Jq8AD8v/1200x759.jpg", price: 734.95 },
  headphones: { url: "https://www.bol.com/nl/nl/p/sony-wh-1000xm5-draadloze-koptelefoon-met-noise-cancelling-zwart/9300000096972714/", image: "https://media.s-bol.com/gMLJEBpA8NpZ/w0kkgoX/545x840.jpg", price: 245 },
  camera: { url: "https://www.bol.com/nl/nl/p/fujifilm-instax-mini-13-instant-camera-dreamy-purple/9300000303263562/", image: "https://media.s-bol.com/YGjk8mBwwxvA/6REPlgn/550x647.jpg", price: 83 },
  perfume: { url: "https://www.bol.com/nl/nl/p/dkny-women-100-ml-eau-de-parfum-damesparfum/9300000160793177/", image: "https://media.s-bol.com/Vx8j9VyqvLvX/r02JvrB/219x1200.jpg", price: 36.38 },
  sneakers: { url: "https://www.bol.com/nl/nl/p/converse-chuck-taylor-all-star-lift-suede-rood-39-eu/9300000190494251/", image: "https://media.s-bol.com/3mx3rANYjYG9/M8WZmM3/550x389.jpg", price: 59.99 },
  watch: { url: "https://www.bol.com/nl/nl/p/daniel-wellington-petite-mini-dw00100745-dameshorloge-o-19-mm/9300000192204798/", image: "https://media.s-bol.com/rWz1RMyWMBWL/OY92yOL/1200x1200.jpg", price: 145 },
  books: { url: "https://www.bol.com/nl/nl/p/atomic-habits/9300000117558865/", image: "https://media.s-bol.com/yG8xJQxZkM0E/rkGygA6/546x840.jpg", price: 15 },
  luggage: { url: "https://www.bol.com/nl/nl/p/trvlmore-suitcase-set-better-20-24-28-black/9300000174688419/", image: "https://media.s-bol.com/V3798Vo428yM/Y766rE2/550x496.jpg", price: 109.99 },
  sofa: { url: "https://www.bol.com/nl/nl/p/beauniv-modulaire-bank-241-cm-fluweel-met-chaise-longue-rechts-en-sierkussens-groen/9300000450219758/", image: "https://media.s-bol.com/vEmXNvnx3LGV/83VAB0W/550x550.jpg", price: 379.99 },
  espresso: { url: "https://www.bol.com/nl/nl/p/de-longhi-dedica-style-ec685-m-pistonmachine-zilver/9200000075880772/", image: "https://media.s-bol.com/KjqVMryQLjNx/v2OWlXM/550x780.jpg", price: 148 },
  turntable: { url: "https://www.bol.com/nl/nl/p/audio-technica-at-lp60x-draaitafel-met-riemaandrijving-zwart/9300000078834871/", image: "https://media.s-bol.com/KEJn2Mkpm0oY/39D2Wn/1200x970.jpg", price: 161.61 },
  bike: { url: "https://www.bol.com/nl/nl/p/popal-daily-dutch-basic-n3-transportfiets-stadsfiets-dames-59-centimeter-ga-teborg-blue/9300000163363707/", image: "https://media.s-bol.com/m9KxAx27MKKp/1wQQY6G/550x363.jpg", price: 304 },
  lamp: { url: "https://www.bol.com/nl/nl/p/rosnek-slimme-booglamp-met-rotan-kap-traploos-dimbare-arc-vloerlamp-e27-fitting-zware-marmeren-voet-bohemian-industrieel-bediening-via-app/9300000285613536/", image: "https://media.s-bol.com/yEnvk5n820wV/Oy2BEpG/550x550.jpg", price: 89.99 },
  plant: { url: "https://www.bol.com/nl/nl/p/monstera-deliciosa-incl-jute-mand-kamerplant-luchtzuiverend-21-cm-70-80-cm/9300000130444655/", image: "https://media.s-bol.com/4PWEOK9WNE71/nM71z5/550x725.jpg", price: 33.99 },
} as const;

export const IMG = {
  chair: BOL.chair.image,
  headphones: BOL.headphones.image,
  camera: BOL.camera.image,
  espresso: BOL.espresso.image,
  // Covers
  coverBirthday: unsplash("photo-1530103862676-de8c9debad1d", 1600),
  coverWedding: unsplash("photo-1519741497674-611481863552", 1600),
  coverHome: unsplash("photo-1586023492125-27b2c045efd7", 1600),
  coverGifts: unsplash("photo-1513885535751-8b9238bd345a", 1600),
  // People
  avatarEmma: unsplash("photo-1494790108377-be9c29b29330", 300),
  avatarSam: unsplash("photo-1507003211169-0a1dd7228f2d", 300),
  avatarLucas: unsplash("photo-1500648767791-00dcc994a43e", 300),
  avatarNoor: unsplash("photo-1438761681033-6461ffad8d80", 300),
};

export const COVER_CHOICES = [IMG.coverBirthday, IMG.coverGifts, IMG.coverWedding, IMG.coverHome];
