const fs=require('node:fs');
const path=require('node:path');
const root=__dirname;
const out=path.join(root,'admin-dist');
fs.rmSync(out,{recursive:true,force:true});
fs.mkdirSync(out,{recursive:true});
for(const file of ['admin-app.js','style.css','supabase.js','config.js','icon-192.png','icon-512.png','admin-manifest.webmanifest','admin-sw.js','plotmark-symbol.svg','plotmark-logo.svg','_headers']){
  const target=file==='admin-app.js'?'app.js':file==='admin-manifest.webmanifest'?'manifest.webmanifest':file==='admin-sw.js'?'sw.js':file;
  fs.copyFileSync(path.join(root,file),path.join(out,target));
}
const html=fs.readFileSync(path.join(root,'admin-panel','index.html'),'utf8')
  .replace('<script src="./supabase.js">','<script>window.PLOTMARK_ADMIN_PAGE=true;window.PLOTMARK_ADMIN_URL=\'https://plotmark-admin.pages.dev/\';</script>\n  <script src="./supabase.js">');
fs.writeFileSync(path.join(out,'index.html'),html.replace('</head>','  <meta name="robots" content="noindex,nofollow,noarchive">\n</head>'));
fs.writeFileSync(path.join(out,'_headers'),"/*\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: strict-origin-when-cross-origin\n  X-Frame-Options: DENY\n  Permissions-Policy: camera=(), microphone=(), geolocation=()\n  Cross-Origin-Opener-Policy: same-origin\n  X-Permitted-Cross-Domain-Policies: none\n  Strict-Transport-Security: max-age=31536000\n  X-Robots-Tag: noindex, nofollow, noarchive\n/index.html\n  Cache-Control: no-store\n");
console.log('PlotMark admin site built in admin-dist/');
