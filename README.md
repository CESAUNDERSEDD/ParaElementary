# Para Elementary

A browser training game for school paraeducators. No build step: it is plain HTML, CSS and JavaScript.

## Put it on GitHub Pages
1. Create a new repository on GitHub, such as `ParaElementary`.
2. Choose **Add file > Upload files**, and drag in everything from this folder (the files themselves, not the folder). Commit.
3. Go to **Settings > Pages**. Under **Branch**, choose `main` and `/ (root)`, then **Save**.
4. After a minute or two the game is at `https://cesaundersedd.github.io/ParaElementary/`.

Keep every file name exactly as it is, including capital letters.

## Put it on another website
Link to the address above, or embed it:

```html
<iframe src="https://cesaundersedd.github.io/ParaElementary/"
        title="Para Elementary" style="width:100%;height:850px;border:0" allowfullscreen></iframe>
```

## What each file does
| File | What it is |
|---|---|
| `index.html` | The page and its styling. Start here. |
| `game.js` | How the game works. Point values and wait times are near the top. |
| `content.js` | Kindergarten, the "read the student" moments, and the conference room cards |
| `grades-1.js` | Pre-K, first and second grade |
| `grades-2.js` | Third, fourth and fifth grade |
| `handbook.js` | The searchable handbook text |
| `reports.js` | The PDF and CSV reports |
| `cloud.js` | The connection to the results database |
| `art.js` | Students, classrooms, doors and the principal, all drawn in code |
| `Landing1.jpg`, `Base1.jpg`, `Lobby1.jpg` | The three scene pictures |
| `Josh1.png`, `Josh2.png` | The guide |
| `Paraeducator-Handbook.pdf` | The handbook download |

To swap a picture, upload a new one with the same file name.

## Where results go
Results are saved in the player's browser and sent to the Firestore database named in `cloud.js`. Players can read only their own. Leaders open **Results** and choose **Leader sign-in**. The list of leader addresses lives in the Firestore rules, in the Firebase console, and never in this repository.

## School links
Add `?school=` and a short code to the address, such as `https://cesaundersedd.github.io/ParaElementary/?school=lincoln-elementary`. Everyone who plays through that link is tagged with that school. Leaders can make these links at the bottom of the **Results** page, and filter every report by school. If you embed the game on another site, put the school link in the `src`.
