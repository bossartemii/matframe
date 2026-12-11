# MatFrame

**Un wrapper di `<iframe>` per i contenuti incorporati che controlli.** Un solo tag, `<mat-frame>`, che si adatta all'altezza del contenuto, comunica con la pagina tramite Promise annullabili e non si rompe mai in silenzio.

Zero dipendenze · circa 5,5 KB compresso · funziona con React, Vue, Angular, PHP, Svelte o HTML puro.

🇬🇧 [English](README.md) · ▶️ [Demo dal vivo](https://bossartemii.github.io/matframe/)

```html
<script src="https://cdn.jsdelivr.net/npm/matframe@0.1/matframe.min.js"></script>

<mat-frame src="https://widget.esempio.it" auto-height lazy handshake></mat-frame>
```

## Installazione

```bash
npm install matframe
```

```js
import 'matframe'; // registra <mat-frame> e window.MatFrame
```

Oppure da CDN: `<script src="https://cdn.jsdelivr.net/npm/matframe@0.1/matframe.min.js"></script>`

## Con React, Vue, Angular e PHP

- **React:** `import { MatFrame } from 'matframe/react'` → `<MatFrame src="..." autoHeight onReady={...} />`
- **Vue 3:** `import { MatFrame } from 'matframe/vue'` → `<MatFrame src="..." auto-height @ready="..." />`
- **Angular:** `import 'matframe'` in `main.ts`, `CUSTOM_ELEMENTS_SCHEMA` nel componente e `[attr.src]="url"` nel template.
- **PHP:** `composer require bossartemii/matframe` → `echo MatFrame::tag($url, ['auto-height' => true]);`

Esempi completi nel [README in inglese](README.md#frameworks).

## Cosa fa

- **Altezza automatica** — il riquadro segue il contenuto, anche se viene da un altro sito.
- **Comunicazione con Promise** — `await frame.call('getInfo')` dalla pagina, `MatFrame.child.call(...)` dal riquadro. Si possono annullare con `AbortSignal`.
- **Niente schermate bianche** — se il contenuto non risponde compaiono un messaggio, *Riprova* e *Apri in nuova scheda*, e distingue "troppo lento" da "caricato ma non risponde".
- **Caricamento lazy** — parte quando entra nello schermo, con uno scheletro animato.
- **Sicurezza semplice** — preset `strict` / `standard` / `trusted` e liste di origini consentite, anche per singola funzione.
- **Tema sincronizzato** — chiaro/scuro passa dalla pagina al riquadro.

## Uso rapido

**Pagina genitore**

```html
<mat-frame id="w" src="https://widget.esempio.it" origin="https://widget.esempio.it"
  auto-height lazy handshake sandbox="trusted" theme="dark"></mat-frame>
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
    .init({ parentOrigins: ['https://tuosito.it'] });
</script>
```

## Testi in italiano

I testi predefiniti sono in inglese. Per l'italiano:

```js
Object.assign(MatFrame.strings, {
  retry: 'Riprova',
  open: 'Apri in nuova scheda ↗',
  noReply: 'Il contenuto si è caricato ma non ha risposto.',
  slow: 'Il caricamento sta impiegando troppo.'
});
```

## Limiti

- Per l'altezza automatica e i messaggi tra siti diversi, la pagina incorporata deve includere `matframe.js` e chiamare `MatFrame.child.init()`. Nessun browser permette di misurare o controllare la pagina di un altro sito senza la sua collaborazione.
- I siti che vietano di essere incorporati (`X-Frame-Options`, `frame-ancestors`) restano bloccati. Il browser non dice perché: con `handshake` MatFrame distingue solo "non si è mai caricato" (`timeout`) da "caricato ma non risponde" (`no-handshake`), e mostra il link per aprirli in una nuova scheda.
- In produzione imposta sempre `origin` sul genitore e `parentOrigins` nel figlio. Per usare `origin` serve `sandbox="trusted"`: senza `allow-same-origin` l'origine del figlio è `"null"`.
- Per contenuti statici (una pagina di documentazione, un sito esterno da mostrare e basta) un normale `<iframe>` resta la scelta più semplice.

Documentazione completa di attributi, API ed eventi nel [README in inglese](README.md).

## Con gli assistenti AI

Per far usare `<mat-frame>` al posto di `<iframe>` in automatico a Claude Code, Cursor, Windsurf, Copilot, Lovable, Bolt, v0 o Replit, copia il file pronto dalla cartella [`integrations/`](integrations).

## Consulenza

Stai costruendo un widget da incorporare nei siti dei tuoi clienti e combatti con CSP, Safari o problemi di altezza? Offro revisioni dell'architettura e supporto all'integrazione a pagamento: [companyardim@gmail.com](mailto:companyardim@gmail.com).

## Licenza

[MIT](LICENSE) — libero per uso personale e commerciale.
