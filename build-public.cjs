const fs=require('node:fs');
const path=require('node:path');
// Public allow-list build: never copy Admin source or admin-panel files.\nconst root=__dirname;
const out=path.join(root,'public-dist');
fs.rmSync(out,{recursive:true,force:true});
fs.mkdirSync(out,{recursive:true});
const files=[
  'index.html','app.js','style.css','supabase.js','config.js',
  'sw.js','manifest.webmanifest','catalogue.json','hero.jpg',
  'icon-192.png','icon-512.png','plotmark-symbol.svg','plotmark-logo.svg',
  '_headers'
];
for(const file of files){
  const source=path.join(root,file);
  if(!fs.existsSync(source))throw new Error('Required public asset is missing: '+file);
  fs.copyFileSync(source,path.join(out,file));
}
console.log('PlotMark public site built in public-dist/ (Admin source excluded).');
