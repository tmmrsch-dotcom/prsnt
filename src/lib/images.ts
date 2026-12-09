/** Product and lifestyle photography (Unsplash). */
export function unsplash(id: string, w = 900) {
  return `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${w}&q=80`;
}

export const IMG = {
  headphones: unsplash("photo-1505740420928-5e560c06d30e"),
  watch: unsplash("photo-1523275335684-37898b6baf30"),
  camera: unsplash("photo-1526170375885-4d8ecf77b99f"),
  sneakers: unsplash("photo-1542291026-7eecbc4a1d0f"),
  chair: unsplash("photo-1567538096630-e0c55bd6374c"),
  perfume: unsplash("photo-1541643600914-78b084683601"),
  sofa: unsplash("photo-1555041469-a586c61ea9bc"),
  turntable: unsplash("photo-1461360228754-6e81c478b882"),
  espresso: unsplash("photo-1517668808822-9ebb02f2a0e6"),
  bike: unsplash("photo-1485965120184-e220f721d03e"),
  lamp: unsplash("photo-1507473885765-e6ed057f782c"),
  plant: unsplash("photo-1485955900006-10f4d324d411"),
  travel: unsplash("photo-1436491865332-7a61a109cc05"),
  books: unsplash("photo-1544716278-ca5e3f4abd8c"),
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
