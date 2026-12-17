# How to get a public link on GitHub (GitHub Pages)

Result: a link like `https://YOUR-USERNAME.github.io/destroyers-presenter/` that opens the app on any phone or computer. Free.

> Important: upload the files **inside** the `destroyers-team-presenter` folder, not the folder itself.
> `index.html` must sit at the top level of the repository.

---

## Method A: from your phone or browser (no Git needed)

1. Go to **github.com** and sign in (or create a free account).
2. Tap **+** (top right) → **New repository**.
3. Repository name: `destroyers-presenter`. Choose **Public**. Tap **Create repository**.
4. On the empty repo page tap **uploading an existing file** (or **Add file → Upload files**).
5. Unzip the package first. Then select and upload:
   - `index.html`
   - the `css` folder
   - the `js` folder
   - `README.md` and this guide (optional)

   On a computer you can drag the files and folders in. On a phone, upload `index.html` first, then use **Add file → Create new file** and type `css/style.css` and `js/app.js` as the name (the `/` creates the folder) and paste each file's text.
6. Scroll down and tap **Commit changes**.
7. Open **Settings → Pages** (left menu).
8. Under **Build and deployment → Source** choose **Deploy from a branch**.
9. Under **Branch** choose `main` and folder `/ (root)`. Tap **Save**.
10. Wait 1–2 minutes and refresh the Pages screen. A green box appears with **Your site is live at …**. That is your link.

---

## Method B: with Git (computer)

```bash
cd destroyers-team-presenter
git init
git add .
git commit -m "Destroyers presenter"
git branch -M main
git remote add origin https://github.com/YOUR-USERNAME/destroyers-presenter.git
git push -u origin main
```

Then do steps 7–10 above (Settings → Pages → Deploy from a branch → `main` → `/ (root)`).

---

## Updating the app later

Change a file on GitHub (open it → pencil icon → edit → **Commit changes**) or push again with Git. The link stays the same and updates in 1–2 minutes.

## Troubleshooting

| Problem | Fix |
|---|---|
| Page shows 404 | `index.html` is not at the top of the repo. Move it out of the sub-folder. Check the repo is **Public** and Pages is set to `main` / root. |
| Page opens but is unstyled or buttons do nothing | The `css` or `js` folder is missing, or folder names are wrong. Names are case sensitive: `css/style.css`, `js/app.js`. |
| Changes do not show | Wait 2 minutes, then hard refresh (Ctrl+Shift+R, or clear the browser cache on a phone). |
| Photos are gone on another device | Photos and names are saved **only in that browser**. Nothing is uploaded to GitHub. Each person adds their own photos and plays the show on their own device. |
| Link looks different from the example | The link is always `https://<your-GitHub-username>.github.io/<repository-name>/`. |

## Privacy

The app never uploads photos. Everything stays in the visitor's browser. Anyone with the link can open the empty editor, but cannot see your photos.
