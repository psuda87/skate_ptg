// Biblioteki w jednym pliku: three.js (MIT), N8AO (CC0), EZ-Tree (MIT). Budowanie: tools/gfx/build.sh
import * as T from 'three';
import {UnrealBloomPass} from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import {SMAAPass} from 'three/examples/jsm/postprocessing/SMAAPass.js';
import {FullScreenQuad} from 'three/examples/jsm/postprocessing/Pass.js';
import {N8AOPass} from 'n8ao';
import {Tree} from './node_modules/@dgreenheck/ez-tree/src/lib/tree.js';
import {loadPreset} from './node_modules/@dgreenheck/ez-tree/src/lib/presets/index.js';
window.THREE=Object.assign({},T); window.GFX={UnrealBloomPass,SMAAPass,FullScreenQuad,N8AOPass,Tree,loadPreset};
