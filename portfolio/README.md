# YOGII Portfolio

A static software engineering portfolio with a 3D particle scene that responds to pointer movement and scrolling.

[Open the hosted portfolio](https://yogeshwaran-portfolio.boiledswift128.chatgpt.site/). The hosted site uses owner-only access.

## Edit the portfolio

- Add projects and case study details in `index.html`, under `projects` and in the project dialogs near the end of the file.
- Add tools and skills in the `toolset` section of `index.html`.
- Edit the layout and colors in `styles.css`. The particle scene lives in `particle-scene.js`.

## Preview locally

Run this from the repository root, then open `http://127.0.0.1:8000/`.

```sh
python -m http.server 8000 --bind 127.0.0.1 --directory portfolio
```

GitHub stores this editable copy. Publish source changes through Sites to update the hosted portfolio.
