// Convierte la descripción cargada en el panel a HTML listo para mostrar.
// - Si ya trae etiquetas HTML (p, br, ul, strong, etc.) se respeta tal cual.
// - Si es texto plano, se escapa y se respetan los saltos de línea:
//   línea en blanco → párrafo nuevo, salto simple → <br>.

const HTML_TAG = /<\/?(p|br|ul|ol|li|div|h[1-6]|table|thead|tbody|tr|td|th|strong|b|em|i|u|span|a|img|hr|blockquote)\b[^>]*>/i

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

export function formatDescription(raw: string | null | undefined): string {
  if (!raw) return ''
  const text = raw.replace(/\r\n?/g, '\n').trim()
  if (!text) return ''

  if (HTML_TAG.test(text)) return text

  return text
    .split(/\n\s*\n/)
    .map((block) =>
      block
        .split('\n')
        .map((line) => escapeHtml(line.trim()))
        .filter(Boolean)
        .join('<br />'),
    )
    .filter(Boolean)
    .map((block) => `<p>${block}</p>`)
    .join('')
}
