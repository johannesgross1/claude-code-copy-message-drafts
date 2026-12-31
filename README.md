# Copy message drafts in Claude Code with one click

**Claude Code mod (plugin) that adds a copy button to every email, WhatsApp, LinkedIn or Slack message Claude drafts for you in the terminal.**

Copying a draft out of a terminal is annoying: you drag over the text, pick up borders and hard line breaks, and clean it up by hand. With this mod, a drafted message appears as a card with buttons. One click puts the clean text on your clipboard.

```
╭──────────────────────────────────────────────────╮
│ An: Alex Example <alex@example.com>              │
│ Betreff: Meeting on Thursday                     │
│                                                  │
│ Hi Alex, does Thursday at 10 am work for you?    │
│                                                  │
│ Text kopieren  Betreff kopieren  E-Mail kopieren │
╰──────────────────────────────────────────────────╯
```

- **Text kopieren** copies the message only, without header lines, borders or terminal line breaks
- **Betreff kopieren** copies the subject line
- **E-Mail kopieren**, **CC kopieren**, **BCC kopieren** copy the addresses without names, separated by commas, ready for any recipient field
- several drafts in one answer each get their own card and buttons
- nothing is sent and nothing is stored, no dependencies

The button labels and header words are German (`An` = to, `Betreff` = subject, `Kanal` = channel). The message itself can be in any language.

## Install

At the prompt of a Claude Code terminal session:

```
/plugin install nachricht-kopieren --marketplace johannesgross1/claude-code-copy-message-drafts
```

From a shell:

```
claude plugin install nachricht-kopieren --marketplace johannesgross1/claude-code-copy-message-drafts
```

In sessions that are already open, run `/reload-plugins` once. Then ask Claude: "Draft a short email to Alex about moving our meeting."

## Requirements

- Claude Code in the terminal, with mods (built and tested on 2.1.358, macOS Terminal.app)
- The fullscreen renderer, so that Claude Code receives your clicks: `/tui fullscreen`

## How it works

1. The mod adds a short instruction to each terminal session: message drafts go into a fenced code block with the info string `nachricht`.
2. It recognizes that block and draws it as a card with buttons, both while the answer is still streaming and when it is finished.
3. A click copies through Claude Code's own clipboard function.

What Claude writes looks like this:

````
```nachricht
An: Alex Example <alex@example.com>
Betreff: Meeting on Thursday

Hi Alex, does Thursday at 10 am work for you?
```
````

Header lines are optional: `An:`, `CC:`, `BCC:`, `Betreff:`, `Kanal:`, `Konto:`. Claude is told never to guess an email address. If it does not know one, only the name is shown and the button is missing.

## Together with other mods

If you also use [clickable links for macOS Terminal.app](https://github.com/johannesgross1/claude-code-macOS-terminal-clickable-links), list `nachricht-kopieren` **before** it under `enabledPlugins` in `~/.claude/settings.json`. Otherwise the link mod draws answers that contain links itself and the buttons are missing.

## FAQ

**How do I copy text from Claude Code without line breaks?**
For message drafts, click "Text kopieren" on the card. The mod copies the original text, not the wrapped terminal lines.

**Does it send emails or messages?**
No. It only copies to your clipboard. You paste and send yourself.

**Does it work in the desktop app or VS Code?**
No, the card is drawn in the terminal only.

**Is it safe?**
The mod is one TypeScript file, [`hooks/register.tsx`](hooks/register.tsx). It reads no files, starts no programs and makes no network requests. Mods run with the same access as Claude Code, so read the code before installing any mod.

## Update, test, undo

- Update: `claude plugin update nachricht-kopieren@nachricht-kopieren`
- Test: `claude plugin test .`
- Turn off: `claude plugin disable nachricht-kopieren@nachricht-kopieren`

## Auf Deutsch

Mod für Claude Code im Terminal: Schreibt Claude eine Nachricht für dich (E-Mail, WhatsApp, LinkedIn, Slack), erscheint sie als Karte mit Kopier-Knopf. Ein Klick kopiert den reinen Text, den Betreff oder die E-Mail-Adresse in die Zwischenablage, ohne Rahmen und ohne Zeilenumbrüche des Terminals. Es wird nichts gesendet und nichts gespeichert.

## License

MIT
