import { expect, test } from 'claude-code/testing'

const P = 'nachricht-kopieren'
const F = '```'
const mount = ($: any, component: string, props: any, surface = 'terminal') =>
  $.ui.mount({ plugin: P, component, requestId: 'm1', surface, props } as any)
const engine = (on: any, gesehen: string[] = []) =>
  on('ui.render', ($: any, e: any) => {
    const { Text } = $.ui.resolve(e)
    gesehen.push(e.props.text ?? e.props.source)
    return <Text>{'engine:' + (e.props.text ?? e.props.source)}</Text>
  })
const kopien = (on: any, isCopied = true) => {
  const liste: string[] = []
  const toasts: string[] = []
  on('ui.copy', (_: any, e: any) => (liste.push(e.text), { value: isCopied ? { isCopied: true } : { isCopied: false, reason: 'no-clipboard' } }))
  on('ui.toast', (_: any, e: any) => (toasts.push(JSON.stringify(e)), { value: undefined }))
  return { liste, toasts }
}
const druecke = async (ui: any, label: RegExp) => {
  const b: any = (await ui.findAll({ type: 'Button' })).find((x: any) => label.test(x.props?.label ?? x.text ?? ''))
  await ui.press({ key: b.key ?? b.props.key })
}

test('Mail mit Betreff: Text davor und danach bleibt, beide Knöpfe kopieren genau', async ($: any, on: any) => {
  const gesehen: string[] = []
  engine(on, gesehen)
  const { liste, toasts } = kopien(on)
  const text = `Hier der Entwurf, siehe [Bericht](https://a.de/x):\n\n${F}nachricht\nAn: Tom\nBetreff: Update KW 1\n\nHi Tom,\n\nalles live: https://a.de\n\nGruß\n${F}\n\nBitte Datum prüfen.`
  const ui = await mount($, 'AssistantMessage', { text, isFirstOfReply: true })
  expect(JSON.stringify(gesehen)).toBe(JSON.stringify(['Hier der Entwurf, siehe [Bericht](https://a.de/x):', 'Bitte Datum prüfen.']))
  await druecke(ui, /Text/)
  await druecke(ui, /Betreff/)
  expect(JSON.stringify(liste)).toBe(JSON.stringify(['Hi Tom,\n\nalles live: https://a.de\n\nGruß', 'Update KW 1']))
  expect(toasts.length).toBe(2)
  await ui.unmount()
})

test('Adressen: je Feld ein Knopf, ohne Namen und doppelte, keiner ohne Adresse', async ($: any, on: any) => {
  engine(on)
  const { liste, toasts } = kopien(on)
  const text = `${F}nachricht\nAn: Tom Muster <tom@a.de>, "Eva" <eva.b+x@sub.b-c.com>, tom@a.de\nCC: [kim@d.org](mailto:kim@d.org)\nBetreff: Test\n\nHi, schreib an info@nicht.de\n${F}`
  const ui = await mount($, 'AssistantMessage', { text, isFirstOfReply: true })
  expect((await ui.findAll({ type: 'Button' })).length).toBe(4)
  await druecke(ui, /E-Mail/)
  await druecke(ui, /CC/)
  expect(JSON.stringify(liste)).toBe(JSON.stringify(['tom@a.de, eva.b+x@sub.b-c.com', 'kim@d.org']))
  expect(/E-Mail kopiert/.test(toasts[0]!)).toBe(true)
  await ui.unmount()
  const ohne = await mount($, 'AssistantMessage', { text: `${F}nachricht\nAn: Tom\nBetreff: Test\n\nHi, info@nicht.de\n${F}`, isFirstOfReply: true })
  expect((await ohne.findAll({ type: 'Button' })).length).toBe(2)
  await ohne.unmount()
})

test('zwei Entwürfe, auch gleiche, haben je eigene Knöpfe', async ($: any, on: any) => {
  engine(on)
  const { liste } = kopien(on)
  const ui = await mount($, 'AssistantMessage', { text: `${F}nachricht\nA\n${F}\n${F}nachricht\nA\n${F}`, isFirstOfReply: true })
  const b: any[] = await ui.findAll({ type: 'Button' })
  expect(b.length).toBe(2)
  expect(new Set(b.map(x => x.key ?? x.props.key)).size).toBe(2)
  await ui.press({ key: b[1].key ?? b[1].props.key })
  expect(liste[0]).toBe('A')
  await ui.unmount()
})

test('andere Codeblöcke und normale Antworten bleiben unberührt', async ($: any, on: any) => {
  const gesehen: string[] = []
  engine(on, gesehen)
  for (const text of ['Hallo', `${F}bash\nls\n${F}`, `${F}nachricht\n\n${F}`, `${F}nachricht\noffen`]) {
    const ui = await mount($, 'AssistantMessage', { text, isFirstOfReply: true })
    expect((await ui.findAll({ type: 'Button' })).length).toBe(0)
    expect(gesehen.pop()).toBe(text)
    await ui.unmount()
  }
})

test('laufende Antwort: Karte erst, wenn der Block zu ist', async ($: any, on: any) => {
  engine(on)
  const { liste } = kopien(on)
  const offen = await mount($, 'CodeBlock', { language: 'nachricht', source: '', isClosed: false })
  expect((await offen.findAll({ type: 'Button' })).length).toBe(0)
  await offen.unmount()
  const zu = await mount($, 'CodeBlock', { language: 'nachricht', source: 'Hi', isClosed: true })
  await druecke(zu, /Text/)
  expect(liste[0]).toBe('Hi')
  await zu.unmount()
})

test('klappt das Kopieren nicht, sagt der Hinweis das', async ($: any, on: any) => {
  engine(on)
  const { toasts } = kopien(on, false)
  const ui = await mount($, 'AssistantMessage', { text: `${F}nachricht\nHi\n${F}`, isFirstOfReply: true })
  await druecke(ui, /Text/)
  expect(/nicht kopiert/.test(toasts[0]!)).toBe(true)
  await ui.unmount()
})
