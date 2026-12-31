import type { EngineInterface, Register } from 'claude-code'

// Ein Entwurf ist ein Codeblock mit dem Wort „nachricht“:
//   ```nachricht
//   An: Tom <tom@beispiel.de>
//   Betreff: Update
//
//   Text der Nachricht
//   ```
const BLOCK = /^(`{3,}|~{3,})nachricht[^\n]*\n([\s\S]*?)\n?^\1[`~]*[ \t]*$/gim
const KOPF = /^(An|CC|BCC|Betreff|Kanal|Konto):[ \t]*(.*)$/i
const MAIL = /[^\s<>()[\],;:"]+@[^\s<>()[\],;:"]+\.[a-z]{2,}/gi

export const REGEL = `# Nachrichtenentwürfe
Every message you draft for the user to send themselves (mail, WhatsApp, LinkedIn, Slack, chat reply, text to copy) goes into the reply as a top-level fenced block whose info string is exactly \`nachricht\`. The terminal draws it as a card with a copy button.
- Optional header lines come first, one each: \`An:\`, \`CC:\`, \`Betreff:\`, \`Kanal:\`. Then one blank line, then the text. The button copies the text only, and \`Betreff\` has its own button.
- For a mail, write each recipient whose address you know from this conversation or a source you read as \`An: Name <address>\` (same for \`CC:\`, \`BCC:\`, several separated by commas). The addresses get their own button. Never guess an address: if you do not know it, write the name only.
- The text is exactly what gets pasted: plain text, links as bare URLs, no Markdown links or headings, no notes to the user.
- One block per message. Notes and open points go outside the block. Never put the block in a list or a quote, and never write the draft to a file or open it in an editor instead.`

type Entwurf = { kopf: [string, string][]; text: string }

export const lies = (quelle: string): Entwurf => {
  const zeilen = quelle.replace(/\r/g, '').split('\n')
  const kopf: [string, string][] = []
  let i = 0
  for (; i < zeilen.length; i++) {
    const m = KOPF.exec(zeilen[i]!)
    if (!m) break
    kopf.push([m[1]!, m[2]!.trim()])
  }
  return { kopf, text: zeilen.slice(i).join('\n').trim() }
}

// Adressen je Kopfzeile, ohne Namen, durch Komma getrennt: so nimmt sie jedes Empfängerfeld an
export const adressen = (kopf: [string, string][]): [string, string][] =>
  ['An', 'CC', 'BCC'].flatMap(feld => {
    const alle = kopf.filter(([k]) => k.toLowerCase() === feld.toLowerCase()).flatMap(([, w]) => w.match(MAIL) ?? [])
    return alle.length ? [[feld === 'An' ? 'E-Mail' : feld, [...new Set(alle)].join(', ')] as [string, string]] : []
  })

// Stabiler Schlüssel je Entwurf, damit jeder Knopf seine eigene Adresse hat
const hash = (s: string): string => {
  let h = 0
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0
  return (h >>> 0).toString(36)
}

const kopiere = async ($: EngineInterface, was: string, text: string, surface: any) => {
  const r = await $.ui.copy({ text, surface })
  await $.ui.toast(r.isCopied ? `${was} kopiert` : `${was} nicht kopiert, bitte von Hand markieren`)
}

const karte = ($: EngineInterface, e: any, quelle: string, nr = 0) => {
  const { Box, Text, Button } = $.ui.resolve(e) as any
  const { kopf, text } = lies(quelle)
  const betreff = kopf.find(([k]) => k.toLowerCase() === 'betreff')?.[1]
  const id = `${hash(quelle)}-${nr}`
  return (
    <Box flexDirection="column" borderStyle="round" borderColor="suggestion" paddingX={1}>
      {kopf.map(([k, w]) => (
        <Text dimColor>{`${k}: ${w}`}</Text>
      ))}
      {kopf.length > 0 ? <Text> </Text> : null}
      <Text>{text}</Text>
      <Text> </Text>
      <Box flexDirection="row" flexWrap="wrap" columnGap={2}>
        <Button key={`text-${id}`} label="Text kopieren" variant="primary" onPress={(p: any) => kopiere($, 'Text', text, p.surface)} />
        {betreff ? <Button key={`betreff-${id}`} label="Betreff kopieren" onPress={(p: any) => kopiere($, 'Betreff', betreff, p.surface)} /> : null}
        {adressen(kopf).map(([feld, liste]) => (
          <Button key={`${feld}-${id}`} label={`${feld} kopieren`} onPress={(p: any) => kopiere($, feld, liste, p.surface)} />
        ))}
      </Box>
    </Box>
  )
}

export const register: Register = on => {
  // Fertige Antwort: Text davor und danach zeichnen die anderen Mods wie sonst (z. B. klickbare Links)
  on('ui.render', { component: 'AssistantMessage' }, async ($, e, next) => {
    const ganz = e.props.text
    const treffer = e.surface === 'terminal' && !e.props.isSummary ? [...ganz.matchAll(BLOCK)].filter(m => lies(m[2]!).text) : []
    if (!treffer.length) return next(e)
    const { Box } = $.ui.resolve(e) as any
    const teile: any[] = []
    let ab = 0
    const text = async (s: string) => {
      if (s.trim()) teile.push(await next({ ...e, props: { ...e.props, text: s.trim(), isFirstOfReply: e.props.isFirstOfReply && !teile.length } }))
    }
    for (const [i, m] of treffer.entries()) {
      await text(ganz.slice(ab, m.index))
      teile.push(karte($, e, m[2]!, i))
      ab = m.index! + m[0].length
    }
    await text(ganz.slice(ab))
    return (
      <Box flexDirection="column" gap={1}>
        {teile}
      </Box>
    )
  })

  // Noch laufende Antwort: gleiche Karte, sobald der Block geschlossen ist
  on('ui.render', { component: 'CodeBlock', props: { language: 'nachricht' } }, ($, e, next) =>
    e.props.isClosed && lies(e.props.source).text ? karte($, e, e.props.source) : next(e),
  )

  // Sagt Claude in jeder Sitzung, wie ein Entwurf ausgegeben wird, sonst gäbe es nichts zu erkennen
  on('prompt.compose', async (_, e, next) => {
    const r = await next(e)
    if (!e.surfaces.includes('terminal')) return r
    return { ...r, sections: [...r.sections, { id: 'nachricht-kopieren:regel', text: REGEL, scope: 'session' as const }] }
  })
}
