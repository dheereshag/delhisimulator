// A scenario for scripts/play.ts that runs check.js with both renderers. How to start it is in docs/phaser-audit.md.
for (const mode of ['webgl', 'canvas']) {
  await open('/tests/phaser/?' + mode);
  let results = '';
  for (let i = 0; i < 60 && !/FAIL|Error|destroy cleanup/.test(results); i++) {
    await wait(500);
    results = await run(`document.querySelector('#results')?.textContent ?? ''`).catch(() => '');
  }
  log(results);
  if (!results.includes('PASS destroy cleanup')) throw Error('The checks failed with ' + mode);
}
