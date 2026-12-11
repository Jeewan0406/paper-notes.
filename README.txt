PAPER NOTES - handwritten-style study notes from research papers
=================================================================

What it does
------------
You give it papers, reports, case studies or books (PDF, Word .docx, EPUB or
text). It reads them section by section and draws study notes that look
handwritten:
- every topic is numbered (1, 2, 3 ...) and has its own colour and icon
- each topic is split into its CORE IDEAS, numbered 1.1, 1.2 ... Each idea
  has a short name and is explained in 2 to 5 complete, plain-English
  sentences, one sentence per line. The notes explain the ideas in simple
  words. They do not copy the text line by line.
- the main sentence of each idea is in bold, and the most important idea of
  each topic is in bold italics
- key numbers get their own card with 2 or 3 sentences on what they mean
- every figure and table is explained in detail: what it shows, how to read
  it, a table of its values with what each value means, the patterns in the
  data (with the sums written out, for example 69.7 - 61.2 = 8.5), and what
  the authors want it to show
- hard words are explained, and diagrams are drawn so that no text overlaps
- summary tiles above the notes show how much was read and checked
- a chat panel ("Ask about your papers") answers follow-up questions

Every idea ends with a citation such as [1, p. 4] (source 1, page 4).
Click it to see the exact words in your file. Each source has its own
colour. An IEEE reference list is at the end.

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

  Automatic (default, recommended)
    1. Get one or more free keys: Google AI Studio (Gemini), Groq,
       OpenRouter or Mistral. Gemini gives the best notes and can read
       figures, so get that one first. Cerebras also gives API keys, but
       its free plan and limits could not be checked for this version:
       read its website before you rely on it.
    2. Paste each key in its box in step 1, then press "Find my AIs".
       The app lists every AI that is ready, best first. It also finds an
       AI program running on this computer, and the AI built into Edge or
       Chrome if your PC has one.
    3. When the first AI reaches its free limit, the app moves to the next
       one in the list and goes on. Every AI is held to the same quote check.
    There is no AI that is free, needs no key at all, and is as accurate as
    these. An AI that runs inside your browser or on your PC needs no key,
    but on a PC with under 8 GB of memory it is slow and weaker. The app
    uses it only after the online ones.
    Before you upload private or unpublished papers, read each provider's
    free-plan terms: they say how text sent to the free plan may be used.

  One provider only (Google Gemini, OpenRouter, Groq, Mistral, Cerebras): pick it,
    paste its key, press "Load models", pick a model ("flash" for Gemini),
    press "Test connection". Keep "Requests per minute" at 5 or lower.

  AI built into this browser: needs no key, and nothing leaves your PC.
    Only some new versions of Edge and Chrome on strong PCs have it. Press
    "Find my AIs" once to let the browser download it.

  On this computer (Ollama, LM Studio, llamafile/llama.cpp): pick the
    provider, start that program first, load models. Set
    "Text per request" to 6000 in More settings. See "Using Ollama" below.
    For LM Studio or llama.cpp, set the model's context length to 8192 or
    more in that program, and allow cross-origin requests (CORS) in its
    server settings.

Using Ollama
------------
- With under 8 GB of memory, an online key is the better choice: small
  models on a small PC are slow and write weaker notes.
- A new Ollama install refuses pages opened from a file, like this app.
  The app tells you when that happens ("Ollama is running on this PC, but
  it does not let this app connect"). To let the app in:
    1. Quit Ollama: click its icon in the taskbar, then Quit.
    2. Open Settings (Windows 11) or Control Panel (Windows 10) and search
       for "environment variables".
    3. Click "Edit environment variables for your account".
    4. Add a new variable. Name: OLLAMA_ORIGINS   Value: null*
       Type the star. Without it ("null" alone), Ollama will not start.
    5. Click OK, then start Ollama again from the Start menu.
  Be aware: this also lets other pages without a web address (a file
  opened in a browser, or a sandboxed frame inside a website) use your
  Ollama while it runs. Quit Ollama when you are not using it.
- The app asks Ollama for room for 8192 tokens in each request. Ollama's
  own default is 4096, which can silently cut off the start of a long
  request. A bigger room needs a little more memory.

The internet, and follow-up questions
-------------------------------------
- "Use the internet to explain words and questions the paper leaves open"
  (step 1): after the notes, the app asks Google Search, through your free
  Gemini key, about words the paper uses without explaining. The answers go
  in a blue box called "Extra help from the internet", with numbered links
  [W1], [W2]. They are never mixed into the notes from your file. Only those
  short words and questions are sent, not your file.
- "Ask about your papers" (pink button, bottom right): type any question.
  The app finds the matching passages in your files on your own computer,
  sends only those passages to the AI, and checks every quote in the answer
  against your file, like the notes. Tick "Also search the internet" to add
  a Google Search answer (needs a Gemini key). It is shown in its own box,
  marked "from the internet", with its links.

Only these servers can be reached by the app (fixed by its security policy):
  generativelanguage.googleapis.com, openrouter.ai, api.groq.com,
  api.mistral.ai, api.cerebras.ai, and localhost / 127.0.0.1 on ports
  11434, 1234 and 8080.
To add another server, edit the "connect-src" list in build.mjs and rebuild.

How the app stops the AI from changing what the paper says
----------------------------------------------------------
- The AI must copy 1 to 3 short exact quotes from your file for every idea,
  and one for every number.
- The app then searches your file for that quote:
    green  ✓              the quote is on the cited page
    orange ≈              most words match, one of the idea's quotes was not
                          found, or a number in it was not seen on the cited
                          pages: check it. A sum the AI writes out, such as
                          65.4 - 61.2 = 4.2, is checked by the app: a correct
                          result is accepted, a wrong one is marked ≈.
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
  the paper as data, and it has no tools. Internet search is done by Google,
  not by the app, and its answers are shown as text in a separate box.
- Harmful content in AI answers. AI answers are read as plain data and shown
  as text only. A strict security policy lets only the app's own, fingerprinted
  code run, so a script hidden in a file or in an AI answer cannot run.
- Data leaks. The page can only contact the AI servers listed above. It
  cannot load anything from other websites.
- Your API keys. They are kept only while the window is open, unless you
  choose "Save my API keys", which locks them with your password (AES-256
  encryption). Each key is sent only to its own service.
- Bad links. Internet links are only shown if they start with http or https,
  and they open in a new window that cannot reach the app.
- Malicious PDFs. PDF files are opened with an up-to-date PDF.js version
  inside the browser's security sandbox. PDF scripts and forms are not run.
Not protected (no software can promise this):
- Malware already on your computer, or someone who uses your computer.
- Text you send to an online AI provider is handled under that provider's
  terms. Do not send confidential papers to a free online plan.
- White text on a white background inside a PDF is not detected yet.
- An AI can still misunderstand a correct quote. Read the original for
  anything important (exams, theses, decisions).
- Internet answers can be wrong or out of date, and web pages can contain
  hidden instructions to the AI. Check the linked sources yourself.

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
Every finished answer is also saved on this computer (in the
PaperNotes-data folder). If a run stops (you press Stop, the internet drops,
or a free daily limit runs out), press "Make handwritten notes" again
later: the parts that were done are reused and do not use your free
requests again.

When something goes wrong
-------------------------
- An AI that does not answer is given up after 3 minutes (10 minutes for an
  AI on this computer, which can be slow). The app then moves to the next AI.
- A per-minute limit: the app waits as long as the server asks, then asks
  the same AI again, so it does not drop to a weaker AI for a short pause.
- A daily limit: the app moves to the next AI in the list. If there is none,
  it stops and tells you; run it again tomorrow to go on.
- A model that was removed or has no free use on your key: the app tries
  the next good model from the same provider.
- An answer cut off because the text was too long: the app splits that part
  into smaller pieces and asks again.

For developers (rebuilding the app)
-----------------------------------
  npm install
  node build.mjs          -> writes dist/PaperNotes.html
Tests (need Playwright): start test/mock-ai.js, then run test/e2e.js,
test/e2e-extra.js, test/e2e-v2.js and test/e2e-builtin.js. Stop the mock and
run test/e2e-reliability.js (it starts its own mock) for time limits, free
limits, model changes, saved answers and Stop. The mock AI adds
one made-up idea per section, one value that is not in the paper and one
wrong sum per figure on purpose, to prove the checks flag them.
e2e-v2.js also checks that no text in any diagram overlaps another.
