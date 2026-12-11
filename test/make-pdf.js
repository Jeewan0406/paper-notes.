const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage();
  await p.goto('file://' + __dirname + '/sample-paper.html');
  await p.pdf({ path: __dirname + '/sample-paper.pdf', format: 'A4', printBackground: true });
  await b.close(); console.log('pdf ok');
})();
