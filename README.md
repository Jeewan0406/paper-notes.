# PaperNotes

PaperNotes turns research papers, reports, case studies and books into simple
handwritten-style study notes. Every point keeps a short quote and a page
number from the source, and the app checks that the quote really is in the
file. It runs on Windows 10/11 with no installation.

**Version 2:** numbered, colour-coded topics with icons; every point written
as a full plain-English sentence; key words in **bold** and the key sentence
of each topic in ***bold italics***; diagrams that never overlap; an automatic
mode that uses every free AI you set up and switches when one hits its free
limit; internet help (Google Search through a free Gemini key) shown in its own
box with links; and a chat panel for follow-up questions.

**Version 2.1 (reliability):** a request that hangs is given up after a time
limit instead of waiting forever; a short per-minute limit makes the app wait
and ask the same AI again instead of dropping to a weaker one; a removed model
is replaced by the next good model from the same provider; every finished
answer is saved, so a run that stops (Stop, lost internet, a used-up daily
limit) goes on from where it stopped; very long paragraphs in Word and EPUB
files are split instead of skipped; Ollama gets room for 8192 tokens per
request; and the app says clearly when a local Ollama blocks it, with the fix
in `README.txt`.

**Version 3 (study notes and a new look):** each topic is split into its core
ideas, and each idea is explained in 2 to 5 complete, plain-English sentences,
one per line, instead of copying the text line by line. Key numbers get their
own cards with 2 or 3 sentences on what they mean. Every figure and table is
explained in detail: what it shows, how to read it, a table of its values with
the meaning of each one, the patterns in the data with the sums written out,
and what the authors want to show. The app checks every sum the AI writes and
marks values it cannot find in the page text. The screen was redesigned: a top
bar that shows which AI is in use, three numbered step cards, a drop zone for
files, a progress card, and summary tiles above the notes. Cerebras was added
as another online AI that takes a key (its free plan was not checked).

## Download

**[Download PaperNotes for Windows (zip, about 1.1 MB)](https://github.com/Jeewan0406/paper-notes./raw/main/PaperNotes-Windows-portable.zip)**

1. Click the link above. The zip goes to your Downloads folder.
2. Right-click the zip and choose **Extract All**.
3. Open the extracted `PaperNotes` folder and double-click **Start-PaperNotes.cmd**.
   If Windows shows a security warning, choose **Run**. If it says "Windows protected your PC", click **More info**, then **Run anyway**.
4. In step 1 of the app, paste a free Google Gemini key (from Google AI Studio)
   and press **Find my AIs**. Read `README.txt` for the other free options.

## What is in the zip

| File | What it does |
|---|---|
| `PaperNotes.html` | The whole app in one file. It opens in Microsoft Edge or any modern browser. |
| `Start-PaperNotes.cmd` | Opens the app in its own Edge window with a separate profile. |
| `README.txt` | The user guide. |
| `THIRD-PARTY-LICENSES.txt` | Licences of the libraries inside the app. |

## Sample output

Made with the test paper in `test/` and a stand-in AI, so the words are test data.

![The start screen: top bar, three step cards and the welcome panel](docs/sample-home.png)

![Summary tiles above the handwritten notes](docs/sample-notes.png)

![A topic split into numbered ideas, each in 2 to 5 sentences, with a key-number card and a flow diagram](docs/sample-topic-methods.png)

![A figure explained: what it shows, how to read it, a table of its values, and the patterns with checked sums](docs/sample-figure.png)

![The chat panel answering a follow-up question](docs/sample-chat.png)

## Build from source

You need Node.js 20 or newer.

```bash
npm install
node build.mjs
```

The app is written to `dist/PaperNotes.html`. The tests in `test/` use a
local mock AI server and Playwright.
