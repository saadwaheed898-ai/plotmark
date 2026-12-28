const fs=require('node:fs');
const path=require('node:path');
const out=path.join(__dirname,'admin-dist');
fs.mkdirSync(out,{recursive:true});
for(const file of ['app.js','style.css','supabase.js','config.js','icon-192.png','icon-512.png','manifest.webmanifest']){
  fs.copyFileSync(path.join(__dirname,file),path.join(out,file));
}
const html=fs.readFileSync(path.join(__dirname,'admin-panel','index.html'),'utf8')
  .replace('<script src="./supabase.js">','<script>window.PLOTMARK_ADMIN_PAGE=true;</script>\n  <script src="./supabase.js">');
fs.writeFileSync(path.join(out,'index.html'),html);

