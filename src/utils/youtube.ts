// Obtiene el ID de un video de YouTube a partir de lo que se pegue en el panel:
// link normal, youtu.be, Shorts, en vivo, /embed/ o el código <iframe> completo.
export function youtubeId(input: string | null | undefined): string | null {
  const text = (input ?? '').trim()
  if (!text) return null
  const match = text.match(
    /(?:youtu\.be\/|youtube(?:-nocookie)?\.com\/(?:embed\/|shorts\/|live\/|v\/|watch\?(?:[^"'\s]*?&(?:amp;)?)?v=))([A-Za-z0-9_-]{11})(?![A-Za-z0-9_-])/
  )
  return match ? match[1] : null
}
