import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const manifest=JSON.parse(fs.readFileSync(path.join(root,'tools/public-assets.json'),'utf8'));
const expected=new Set(manifest.files);
const walk=dir=>fs.readdirSync(dir,{withFileTypes:true}).flatMap(entry=>{const name=path.join(dir,entry.name);if(entry.isSymbolicLink())throw Error('Public assets must not link to private source files: '+name);return entry.isDirectory()?walk(name):[path.relative(root,name).replaceAll(path.sep,'/')];});
const files=walk(path.join(root,'public'));
for(const name of files){
 if(!expected.has(name))throw Error('Unreviewed public asset: '+name+'; update tools/public-assets.json for intentional runtime assets.');
 if(/\/(photos?|captures?|depth|lidar|scans?|raw|source)(\/|\.)/i.test(name)||/\.(heic|heif|ply|glb|gltf|usdz|bin|zip|mov|mp4|exr)$/i.test(name)||/\/(photo-poses|provenance|manifest|room-\d)/i.test(name))throw Error('Private source artifact in public build: '+name);
}
for(const name of expected)if(!files.includes(name))throw Error('Missing public runtime asset: '+name);
const cname=fs.readFileSync(path.join(root,'CNAME'),'utf8').trim();
if(cname!=='office.trovster.com'||fs.readFileSync(path.join(root,'public/CNAME'),'utf8').trim()!==cname)throw Error('Custom domain files disagree.');
const sources=walk(path.join(root,'src'));
for(const name of sources){if(!/\.(ts|json)$/.test(name))continue;const text=fs.readFileSync(path.join(root,name),'utf8');if(/(?:from\s*|import\s*\()\s*['"`][^'"`]*(?:data\/|local-source\/)|(?:loadAsync|fetch)\s*\(\s*['"`][^'"`]*(?:\/photos\/|\/reference\.ply|photo-poses\.json)/.test(text))throw Error('Public source imports private capture data: '+name);}
const built=path.join(root,'dist');
if(process.argv.includes('--dist')){
 if(!fs.existsSync(built))throw Error('Build dist/ before auditing the deployment.');
 const output=walk(built);
 if(output.some(name=>/\/(data|local-source|photos?|captures?|depth|lidar)(\/|\.)|\.(ply|glb|gltf|usdz|bin|heic)$/i.test(name)))throw Error('Private capture artifact in dist/.');
 if(fs.readFileSync(path.join(built,'CNAME'),'utf8').trim()!==cname)throw Error('Production CNAME missing.');
 console.log(`Deployment audit passed: ${output.length} files; no capture photos, LiDAR, depth or scene exports.`);
}
console.log(`Public asset audit passed: ${files.length} explicitly allowed runtime assets.`);
