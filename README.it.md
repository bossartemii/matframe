# MatFrame

**Un `<iframe>` migliore.** Un solo tag, `<mat-frame>`, che si adatta all'altezza del contenuto, comunica con la pagina tramite Promise e non si rompe mai in silenzio.

Zero dipendenze · circa 4 KB compresso · web component standard, funziona con qualsiasi framework (o senza).

🇬🇧 [English](README.md) · ▶️ [Demo dal vivo](https://bossartemii.github.io/matframe/)

```html
<script src="https://cdn.jsdelivr.net/gh/bossartemii/matframe@0.1.0/matframe.js"></script>

<mat-frame src="https://widget.esempio.it" auto-height lazy handshake></mat-frame>
```

## Cosa fa

- **Altezza automatica** — il riquadro segue il contenuto, anche se viene da un altro sito.
- **Comunicazione con Promise** — `await frame.call('getInfo')` dalla pagina, `MatFrame.child.call(...)` dal riquadro.
- **Niente schermate bianche** — se il contenuto non risponde compaiono un messaggio, *Riprova* e *Apri in nuova scheda*.
- **Caricamento lazy** — parte quando entra nello schermo, con uno scheletro animato.
- **Sicurezza semplice** — preset `strict` / `standard` / `trusted` e filtro sull'origine.
- **Tema sincronizzato** — chiaro/scuro passa dalla pagina al riquadro.

## Uso rapido

**Pagina genitore**

```html
<mat-frame id="w" src="https://widget.esempio.it" origin="https://widget.esempio.it"
  auto-height lazy handshake sandbox="standard" theme="dark"></mat-frame>
<script>
  const w = document.getElementById('w');
  w.expose({ salva: (dati) => api.salva(dati) });
  w.addEventListener('mf-ready', async () => console.log(await w.call('getInfo')));
</script>
```

**Pagina incorporata (figlio)**

```html
<script src="matframe.js"></script>
<script>
  MatFrame.child
    .expose({ getInfo: () => ({ utenti: 42 }) })
    .init({ parentOrigin: 'https://tuosito.it' });
</script>
```

## Testi in italiano

I testi predefiniti sono in inglese. Per l'italiano:

```js
Object.assign(MatFrame.strings, {
  retry: 'Riprova',
  open: 'Apri in nuova scheda ↗',
  noReply: 'Il contenuto non ha risposto in tempo.',
  slow: 'Il caricamento sta impiegando troppo.'
});
```

## Limiti

- Per l'altezza automatica e i messaggi tra siti diversi, la pagina incorporata deve includere `matframe.js` e chiamare `MatFrame.child.init()`. Nessun browser permette di misurare o controllare la pagina di un altro sito senza la sua collaborazione.
- I siti che vietano di essere incorporati (`X-Frame-Options`, `frame-ancestors`) restano bloccati: MatFrame lo rileva con `handshake` e mostra il link per aprirli in una nuova scheda.
- In produzione imposta sempre `origin` sul genitore e `parentOrigin` nel figlio.

Documentazione completa di attributi, API ed eventi nel [README in inglese](README.md).

## Con gli assistenti AI

Per far usare `<mat-frame>` al posto di `<iframe>` in automatico a Claude Code, Cursor, Windsurf, Copilot, Lovable, Bolt, v0 o Replit, copia il file pronto dalla cartella [`integrations/`](integrations).

## Licenza

[MIT](LICENSE) — libero per uso personale e commerciale.
