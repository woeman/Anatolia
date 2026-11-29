// Shrinks one AGORA philosopher .glb into a 3D tour guide for js/guide.js (keeps idle, talk, point, bow and cheer;
// 768 px WebP texture; simplified, meshopt-compressed geometry). Then gzip -9 it into assets/guides/<id>.glb.gz.
// Needs: npm i @gltf-transform/core@4.2.1 @gltf-transform/extensions@4.2.1 @gltf-transform/functions@4.2.1 meshoptimizer@0.22.0 sharp@0.33.5
// Usage: node tools/guide-compress.mjs <in.glb> <out.glb> 768 0.5 0.005 && gzip -9 <out.glb>
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { resample, prune, dedup, textureCompress, meshopt, weld, simplify } from '@gltf-transform/functions';
import { MeshoptEncoder, MeshoptDecoder, MeshoptSimplifier } from 'meshoptimizer';
import sharp from 'sharp';
const [,, src, out, tex='512'] = process.argv;
await MeshoptEncoder.ready; await MeshoptSimplifier.ready; await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.encoder':MeshoptEncoder,'meshopt.decoder':MeshoptDecoder});
const doc = await io.read(src);
const root = doc.getRoot();
const KEEP = {Idle:'idle',Talk_with_Hands_Open:'talk',Talk_with_Right_Hand_Open:'point',Formal_Bow:'bow',Cheer_with_One_Hand_Up:'cheer'};
console.log('anims', root.listAnimations().map(a=>a.getName()).join(','), 'tris', root.listMeshes().map(m=>m.listPrimitives().map(p=>p.getIndices()?.getCount()/3)).flat(), 'tex', root.listTextures().map(t=>t.getSize()));
for (const a of root.listAnimations()) { const k = KEEP[a.getName()]; if (!k) a.dispose(); else a.setName(k); }
await doc.transform(
  resample({ tolerance: 1e-3 }), prune(), dedup(), weld(), simplify({ simplifier: MeshoptSimplifier, ratio: +(process.argv[5]||0.5), error: +(process.argv[6]||0.002) }),
  textureCompress({ encoder: sharp, targetFormat: 'webp', resize: [+tex, +tex], quality: 78 }),
  meshopt({ encoder: MeshoptEncoder, level: 'high' }),
);
await io.write(out, doc);
