# nachricht-kopieren

Mod für Claude Code im Terminal. Schreibt Claude eine Nachricht für dich (Mail, WhatsApp, LinkedIn, Slack), erscheint sie im Chat als Karte mit dem Knopf „Text kopieren“. Hat sie einen Betreff, gibt es dafür einen eigenen Knopf. Ein Klick legt den reinen Text in die Zwischenablage, ohne Rahmen und ohne Zeilenumbrüche des Terminals.

- Erkannt wird ein Codeblock mit dem Wort `nachricht`. Kopfzeilen `An:`, `CC:`, `Betreff:`, `Kanal:` stehen oben und werden nicht mitkopiert.
- Der Mod sagt Claude in jeder Sitzung selbst, dass Entwürfe so ausgegeben werden.
- Es wird nichts gesendet und nichts gespeichert.
- **Reihenfolge:** In `~/.claude/settings.json` muss der Mod unter `enabledPlugins` vor `macos-terminal-clickable-links` stehen. Sonst zeichnet der Link-Mod Antworten mit Links selbst und der Knopf fehlt.
- In schon offenen Sitzungen einmal `/reload-plugins`.

Test: `claude plugin test .`
Abschalten: `claude plugin disable nachricht-kopieren@nachricht-kopieren`
