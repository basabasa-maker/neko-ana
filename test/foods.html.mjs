// 食べ物の見本帳。node test/foods.html.mjs → dist/foods.html
import { build } from 'esbuild'; import { writeFileSync } from 'node:fs';
const src = `import * as THREE from 'three';import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';import {ITEMS} from './src/items.js';import {foodGeometry,foodMaterial} from './src/foods.js';
const r=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});r.setPixelRatio(2);r.toneMapping=THREE.NeutralToneMapping;r.toneMappingExposure=1.05;r.setSize(1100,1000);document.body.append(r.domElement);
const s=new THREE.Scene();s.background=new THREE.Color('#dff3ee');s.environment=new THREE.PMREMGenerator(r).fromScene(new RoomEnvironment(),.04).texture;s.environmentIntensity=.4;
s.add(new THREE.HemisphereLight('#fff4de','#b98a78',.75));const d=new THREE.DirectionalLight('#ffeccb',3);d.position.set(-10,20,-3);s.add(d);
const m=foodMaterial();let i=0;window.tri={};for(const k in ITEMS){const g=foodGeometry(k),I=ITEMS[k],me=new THREE.InstancedMesh(g,m,1);const q=new THREE.Object3D();q.position.set((i%6-2.5)*2.4,0,((i/6|0)-2)*2.3);if(I.shape==='cap')q.rotation.z=Math.PI/2;q.scale.setScalar(1/I.reach);q.updateMatrix();me.setMatrixAt(0,q.matrix);s.add(me);tri[k]=g.attributes.position.count/3;i++}
const c=new THREE.PerspectiveCamera(30,1.1,1,99);c.position.set(0,20,13);c.lookAt(0,0,.2);r.render(s,c);document.title='ok';`;
const o = await build({ stdin: { contents: src, resolveDir: '.' }, bundle: true, write: false, format: 'iife', logLevel: 'error' });
writeFileSync('dist/foods.html', '<!DOCTYPE html><meta charset=utf-8><body style="margin:0"><script>' + o.outputFiles[0].text.replace(/<\/script/gi, '<\\/script') + '</script>');
