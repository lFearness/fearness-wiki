import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { resolve } from 'node:path';
import { readFileSync,writeFileSync } from 'node:fs';
import { assetRevision,assetManifest } from './tools/asset-revision.mjs';
// Versiona o cache a cada alteração real de mídia ou do worker. Caminhos relativos para GitHub Pages.
function fearnessCache(){let config;return {name:'fearness-cache-revision',apply:'build',configResolved(c){config=c},closeBundle(){
 const dist=resolve(config.root,config.build.outDir),file=resolve(dist,'sw.js');const source=readFileSync(file,'utf8');const revision=assetRevision(config.publicDir,source);writeFileSync(file,source.replace('__FEARNESS_ASSET_REVISION__',revision).replace('/*__ASSET_MANIFEST__*/{}',JSON.stringify({...assetManifest(resolve(config.publicDir,'assets')),...assetManifest(resolve(config.publicDir,'modular-v15'),'modular-v15')})));
}}}
export default defineConfig({base:'./',plugins:[react(),fearnessCache()],build:{target:'es2020',assetsInlineLimit:0,copyPublicDir:true,chunkSizeWarningLimit:600}});
