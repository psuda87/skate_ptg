#!/bin/sh
# npm i --legacy-peer-deps esbuild@0.21.5 three@0.160.1 n8ao@1.9.4 @dgreenheck/ez-tree@1.1.0  (w katalogu $1)
set -e; H=$(cd "$(dirname "$0")" && pwd); cp $H/entry.js $H/stub.js $1/; cd $1
cat > b.js <<'J'
require('esbuild').build({entryPoints:['entry.js'],bundle:true,minify:true,format:'iife',outfile:'gfx.js',legalComments:'none',plugins:[{name:'s',setup(b){b.onResolve({filter:/^postprocessing$/},()=>({path:require('path').resolve('stub.js')}));b.onResolve({filter:/\/textures$/},()=>({path:require('path').resolve('stub.js')}));}}]}).catch(()=>process.exit(1));
J
node b.js; cp gfx.js $H/../../lib/gfx.js; ls -la $H/../../lib
