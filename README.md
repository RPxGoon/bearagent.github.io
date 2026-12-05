<p align="center"><img src="assets/img/bear-mark.svg" width="96" alt="Bear Agent"></p>

<h1 align="center">Bear Agent website</h1>

<p align="center">The home page and contact page for <a href="https://github.com/RPxGoon/bear-agent">Bear Agent</a>.<br>
Plain HTML, CSS and JavaScript: no build step, nothing to install.</p>

## What's here

| Page | |
|---|---|
| `index.html` | Welcome hero with the panel's animated flow-field backdrop, an app preview with a chat that plays in, features, free & private (LM Studio) setup, one-line install with copy buttons, a live theme picker, FAQ |
| `contact.html` | Discord, bug report, feature idea and contribute links, plus a contact form |
| `404.html` | A friendly not-found page |

`assets/css/site.css` holds all styling (themes are five colour tokens on `<html data-theme>`),
`assets/js/backdrop.js` is the animated background, `assets/js/site.js` everything interactive.

## Host it on GitHub Pages

1. Open the repository's **Settings → Pages**.
2. Under **Build and deployment**, pick **Deploy from a branch**, branch **main**, folder **/ (root)**, and press **Save**.
3. After a minute the site is live at `https://<your-user>.github.io/bear-agent-website/`.

GitHub Pages on a **private** repository needs a paid GitHub plan. On a free account, make the
repository public first (**Settings → General → Danger Zone → Change visibility**).

**Custom domain:** add it under **Settings → Pages → Custom domain**, then change
`<base href="/bear-agent-website/">` at the top of `404.html` to `<base href="/">`. Do the same if
you rename the repository (use the new name).

## Change the links

Edit `assets/js/config.js`:

```js
window.BEAR_SITE = {
  repo: "RPxGoon/bear-agent",                 // GitHub repo for docs, issues and the contact form
  discord: "https://discord.gg/WQxUfj9X5x",   // Discord invite
  contactEmail: "",                           // optional: see below
};
```

**Contact form.** With `contactEmail` empty, the form opens a pre-filled GitHub issue on the repo
(nothing to set up). Put an address there and it opens the visitor's email app addressed to you
instead.

## Preview locally

```bash
python3 -m http.server 8000
# then open http://localhost:8000
```

Everything respects `prefers-reduced-motion`: the backdrop shows one still frame and the
animations are switched off.

## License

MIT, see [LICENSE](LICENSE).
