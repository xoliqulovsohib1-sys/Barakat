import {build} from 'esbuild';import fs from 'fs';import crypto from 'crypto';
await build({entryPoints:['src/main.jsx'],bundle:true,minify:true,format:'iife',target:['safari15'],jsxFactory:'h',jsxFragment:'Fragment',outfile:'dist/app.js',logLevel:'warning'});
await build({entryPoints:['src/style.css'],bundle:true,minify:true,target:['safari16.2'],outfile:'dist/app.css',logLevel:'warning'});
fs.copyFileSync('src/index.html','dist/index.html');fs.copyFileSync('src/manifest.webmanifest','dist/manifest.webmanifest');
const v=crypto.createHash('sha1').update(['app.js','app.css','index.html'].map(f=>fs.readFileSync('dist/'+f)).join('')).digest('hex').slice(0,8);
fs.writeFileSync('dist/sw.js',fs.readFileSync('src/sw.js','utf8').replace('__V__',v));console.log('v',v,fs.statSync('dist/app.js').size,fs.statSync('dist/app.css').size);
