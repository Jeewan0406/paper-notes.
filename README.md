# PaperNotes

PaperNotes turns research papers, reports, case studies and books into simple
handwritten-style study notes. Every point keeps a short quote and a page
number from the source, and the app checks that the quote really is in the
file. It runs on Windows 10/11 with no installation.

## Download

**[Download PaperNotes for Windows (zip, about 1.1 MB)](https://github.com/Jeewan0406/paper-notes./raw/main/PaperNotes-Windows-portable.zip)**

1. Click the link above. The zip goes to your Downloads folder.
2. Right-click the zip and choose **Extract All**.
3. Open the extracted `PaperNotes` folder and double-click **Start-PaperNotes.cmd**.
   If Windows shows a security warning, choose **Run**. If it says "Windows protected your PC", click **More info**, then **Run anyway**.
4. Read `README.txt` inside the folder for how to pick a free AI provider.

## What is in the zip

| File | What it does |
|---|---|
| `PaperNotes.html` | The whole app in one file. It opens in Microsoft Edge or any modern browser. |
| `Start-PaperNotes.cmd` | Opens the app in its own Edge window with a separate profile. |
| `README.txt` | The user guide. |
| `THIRD-PARTY-LICENSES.txt` | Licences of the libraries inside the app. |

## Sample output

![Sample notes for a case study](docs/sample-output-case-study.png)

![Sample figure explanation](docs/sample-output-figure.png)

## Build from source

You need Node.js 20 or newer.

```bash
npm install
node build.mjs
```

The app is written to `dist/PaperNotes.html`. The tests in `test/` use a
local mock AI server and Playwright.
