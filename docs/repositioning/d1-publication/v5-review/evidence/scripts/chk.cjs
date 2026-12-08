const H = require('./lib.cjs');
H.run({ profile: 'v5' }, async (s) => { console.log(JSON.stringify(await H.projects(s.page))); console.log(Object.keys(await s.storage()).join('\n')); console.log((await s.ids()).slice(0,40).join(' ')); });
