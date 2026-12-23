// Wspólne ustawienia testów w przeglądarce: katalog projektu, Playwright i ścieżka do Chrome.
const path=require('path'),fs=require('fs');
const ROOT=path.join(__dirname,'..').replace(/\\/g,'/');
let pw; for(const n of[process.env.PLAYWRIGHT,'playwright','playwright-core','/opt/node-tools/node_modules/playwright']){ if(!n)continue; try{ pw=require(n); break; }catch(e){} }
if(!pw){ console.error('Brakuje Playwright: npm install'); process.exit(1); }
const CHROME=process.env.CHROME||['/usr/bin/google-chrome','/usr/bin/chromium','C:/Program Files/Google/Chrome/Application/chrome.exe','/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].find(f=>fs.existsSync(f));
fs.mkdirSync(ROOT+'/out',{recursive:true});
module.exports={ROOT,CHROME,PAGE:'file://'+(ROOT[0]==='/'?'':'/')+ROOT,chromium:pw.chromium};
