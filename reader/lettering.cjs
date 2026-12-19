// Artwork corrections use absolute coordinates. Keep the original balloon
// dimensions for revised dialogue, including when exporting the other languages.
const layout = require('./ru-layout.json')
function original(text) {
  return layout[text]?.key ?? text
}

function fit(ctx, text, face, size, width, height) {
  for (let z = size; z >= 24; z--) {
    ctx.font = z + 'px Type' + face
    const lines = ['']
    for (const word of text.split(' ')) {
      const next = (lines.at(-1) + ' ' + word).trim()
      if (ctx.measureText(next).width <= width) lines[lines.length - 1] = next
      else lines.push(word)
    }
    const lh = Math.ceil(z * 1.17)
    if (lines.length * lh > height || lines.some(s => ctx.measureText(s).width > width)) continue
    // Keep the end of a short sentence on its own line where possible.
    if (lines.length === 2) {
      const sentences = text.split(/(?<=[.!?]) /)
      if (sentences.length === 2 && sentences.every(s => ctx.measureText(s).width <= width)) {
        return {lines: sentences, z, lh}
      }
    }
    if (lines.length > 1 && lines.at(-1).length < 8) {
      const prev = lines.at(-2).split(' ')
      const last = prev.pop() + ' ' + lines.at(-1)
      if (prev.length && ctx.measureText(last).width <= width) {
        lines[lines.length - 2] = prev.join(' ')
        lines[lines.length - 1] = last
      }
    }
    return {lines, z, lh}
  }
  throw Error('Text does not fit: ' + text)
}
module.exports = {original, fit}
