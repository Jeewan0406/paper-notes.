const JSZip = require('../node_modules/jszip');
const fs = require('fs');
(async () => {
  const z = new JSZip();
  z.file('mimetype', 'application/epub+zip', { compression: 'STORE' });
  z.file('META-INF/container.xml', '<?xml version="1.0"?><container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container"><rootfiles><rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/></rootfiles></container>');
  z.file('OEBPS/content.opf', '<?xml version="1.0"?><package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="id"><metadata xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:identifier id="id">test-book</dc:identifier><dc:title>Reading Habits: A Short Test Book</dc:title><dc:creator>Priya Shrestha</dc:creator></metadata><manifest><item id="c1" href="ch1.xhtml" media-type="application/xhtml+xml"/><item id="c2" href="ch2.xhtml" media-type="application/xhtml+xml"/></manifest><spine><itemref idref="c1"/><itemref idref="c2"/></spine></package>');
  const ch = (t, ps) => `<?xml version="1.0"?><html xmlns="http://www.w3.org/1999/xhtml"><head><title>${t}</title></head><body><h1>${t}</h1>${ps.map((p) => `<p>${p}</p>`).join('')}</body></html>`;
  z.file('OEBPS/ch1.xhtml', ch('Chapter 1: Why Reading Habits Form', ['A reading habit forms when reading is repeated at the same time and place each day. Habits need a cue, a routine and a reward, and reading is no different.', 'In this book, a habit means a behaviour that happens with little conscious effort. Students who read at the same time each evening are more likely to keep reading over a whole year.', 'Families shape habits early. Children who see adults reading at home often copy them, but this is a pattern, not a rule.']));
  z.file('OEBPS/ch2.xhtml', ch('Chapter 2: Building a Reading Routine', ['Start with 10 minutes a day and add 5 minutes each week until you reach 30 minutes. Small steps make the routine easier to keep.', 'Choose a fixed cue, such as after dinner, and keep the book in the same place. Track each day on a calendar so that progress is visible.', 'If a day is missed, restart the next day instead of trying to read double. Missing one day does not break a habit, but missing many days in a row does.']));
  fs.writeFileSync(__dirname + '/sample-book.epub', await z.generateAsync({ type: 'nodebuffer' }));
  console.log('epub ok');
})();
