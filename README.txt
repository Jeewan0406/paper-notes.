PAPER NOTES - handwritten-style study notes from research papers
=================================================================

What it does
------------
You give it papers, reports, case studies or books (PDF, Word .docx, EPUB or
text). It reads them section by section and draws study notes that look
handwritten: numbered boxes, star bullets, highlighted numbers, "words to
know", hand-drawn diagrams, and every table and figure explained.

Every point ends with a citation such as [1, p. 4] (source 1, page 4).
Each source has its own colour. An IEEE reference list is at the end.

Nothing to install
------------------
1. Extract the whole zip into a normal folder (for example Documents or a
   USB stick). Do not run it from inside the zip.
2. Double-click  Start-PaperNotes.cmd
   It opens the app in its own Microsoft Edge window (Edge comes with
   Windows 10 and 11). The app's settings stay in the "PaperNotes-data"
   folder next to it, so you can carry the folder on a USB stick.
3. If Windows asks "Do you want to run this file?", choose Run. The .cmd file
   is plain text: you can open it in Notepad to see every line it runs.
   If Edge is missing, it opens PaperNotes.html in your default browser.
   You can also double-click PaperNotes.html directly.

Choosing the AI (free options)
------------------------------
The app needs an AI model to read the text. If your computer has under 8 GB
of memory, use an ONLINE provider. Models that run on a small computer are
slow and much less accurate on long papers.

  Google Gemini (default)
    1. Sign in at Google AI Studio and create an API key.
    2. In the app: Provider = Google Gemini, paste the key, press
       "Load models", pick a model (a "flash" model is usually the free,
       fast choice), press "Test connection".
    Free plans limit requests per minute and per day. Keep
    "Requests per minute" at 5 or lower. If you reach the limit, the app
    waits and tries again.
    Before you upload private or unpublished papers, read Google's terms
    for the free tier: they say how text sent to the free tier may be used.

  OpenRouter, Groq, Mistral: also have free plans. Pick the provider,
    paste that provider's key, load models.

  On this computer (Ollama, LM Studio, llamafile/llama.cpp): pick the
    provider, start that program first, load models. Set
    "Text per request" to 6000 in More settings. If the program refuses the
    connection, allow this app in that program's settings (for Ollama the
    setting is called OLLAMA_ORIGINS); see that program's own manual.

Only these servers can be reached by the app (fixed by its security policy):
  generativelanguage.googleapis.com, openrouter.ai, api.groq.com,
  api.mistral.ai, and localhost / 127.0.0.1 on ports 11434, 1234 and 8080.
To add another server, edit the "connect-src" list in build.mjs and rebuild.

How the app stops the AI from changing what the paper says
----------------------------------------------------------
- The AI must copy a short exact quote from your file for every point.
- The app then searches your file for that quote:
    green  ✓              the quote is on the cited page
    orange ≈              most words match, or a number in the point was not
                          seen on that page: check it
    red    ⚠ not found    the quote is not in the file: the AI may have made
                          it up. The point is underlined in red. Read the page.
- If the quote is on a different page, the app corrects the page number.
- Tick "Show the supporting quotes" above the notes to see every quote.
- Tick "Hide points marked ⚠" to remove unverified points.
This check is strong, but it is not perfect: a correct quote can still be
explained wrongly. Always check important points against the original.

Security: what the app protects against, and what it cannot
-----------------------------------------------------------
Protected:
- Hidden instructions in papers ("prompt injection"). Text that is too
  small to see or placed outside the page is removed before it reaches the
  AI and is listed in the red "Check before you trust" box. Lines that look
  like instructions to an AI are also listed there. The AI is told to treat
  the paper as data, it has no tools, and it cannot open websites.
- Harmful content in AI answers. AI answers are read as plain data and shown
  as text only. A strict security policy lets only the app's own, fingerprinted
  code run, so a script hidden in a file or in an AI answer cannot run.
- Data leaks. The page can only contact the AI servers listed above. It
  cannot load anything from other websites.
- Your API key. It is kept only while the window is open, unless you choose
  "Save my API key", which locks it with your password (AES-256 encryption).
- Malicious PDFs. PDF files are opened with an up-to-date PDF.js version
  inside the browser's security sandbox. PDF scripts and forms are not run.
Not protected (no software can promise this):
- Malware already on your computer, or someone who uses your computer.
- Text you send to an online AI provider is handled under that provider's
  terms. Do not send confidential papers to a free online plan.
- White text on a white background inside a PDF is not detected yet.
- An AI can still misunderstand a correct quote. Read the original for
  anything important (exams, theses, decisions).

Files
-----
  Start-PaperNotes.cmd      launcher (Edge app window, separate profile)
  PaperNotes.html           the whole app in one file
  README.txt                this file
  THIRD-PARTY-LICENSES.txt  licences of the libraries and fonts inside

Saving your notes
-----------------
  "Print / Save as PDF": choose "Save as PDF" as the printer.
  "Save notes (HTML)": one file you can open later in any browser.
Results are also remembered on this computer, so running the same file
again with the same settings does not use your free requests again.

For developers (rebuilding the app)
-----------------------------------
  npm install
  node build.mjs          -> writes dist/PaperNotes.html
Tests (need Playwright): start test/mock-ai.js, then run test/e2e.js and
test/e2e-extra.js. The mock AI adds one made-up point per section on
purpose, to prove the quote check flags it.
