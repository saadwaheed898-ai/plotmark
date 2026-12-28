const fs=require('node:fs');
const path=require('node:path');
const root=__dirname;
const out=path.join(root,'admin-dist');
fs.rmSync(out,{recursive:true,force:true});
fs.mkdirSync(out,{recursive:true});
for(const file of ['app.js','style.css','supabase.js','config.js','icon-192.png','icon-512.png','admin-manifest.webmanifest','admin-sw.js','plotmark-symbol.svg','plotmark-logo.svg','_headers']){
  const target=file==='admin-manifest.webmanifest'?'manifest.webmanifest':file==='admin-sw.js'?'sw.js':file;\n  fs.copyFileSync(path.join(root,file),path.join(out,target));
}
const html=fs.readFileSync(path.join(root,'admin-panel','index.html'),'utf8')
  .replace('<script src="./supabase.js">','<script>window.PLOTMARK_ADMIN_PAGE=true;</script>\n  <script src="./supabase.js">');
fs.writeFileSync(path.join(out,'index.html'),html);
fs.writeFileSync(path.join(out,'_redirects'),'/* /index.html 200\n');
console.log('PlotMark admin site built in admin-dist/');
