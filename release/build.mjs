// Build into a fresh temporary directory, then publish only approved static types from site/.
import { mkdtemp, readdir, mkdir, readFile, writeFile, rename } from 'node:fs/promises';
import path from 'node:path';
const allowIndex = process.env.VERCEL_ENV === 'production' && process.env.DRUMBOOKS_INDEXING_APPROVED === 'yes';
// Do not let a first-deployment promotion publish even a noindex copy of the site.
if ((process.env.VERCEL_ENV && process.env.VERCEL_ENV !== 'preview' || process.env.VERCEL === '1' && !process.env.VERCEL_ENV) && !allowIndex) {
  throw new Error('This release candidate is authorised for Preview only.');
}
const source = 'site', output = await mkdtemp('.drumbooks-output-');
async function copy(dir='') {
  for (const entry of await readdir(path.join(source,dir), {withFileTypes:true})) {
    const rel=path.join(dir,entry.name), target=path.join(output,rel);
    if(entry.name.startsWith('.') || entry.isSymbolicLink()) throw Error('Unexpected entry: '+rel);
    if(entry.isDirectory()){await mkdir(target); await copy(rel);continue;}
    if(!entry.isFile() || !/\.(html|css|js|svg|png|jpg|pdf|xml|txt)$/.test(rel)) throw Error('Unexpected asset: '+rel);
    let bytes=await readFile(path.join(source,rel));
    if(allowIndex && rel.endsWith('index.html')) bytes=bytes.toString().replace('content="noindex,nofollow"', 'content="index,follow"');
    if(allowIndex && rel==='robots.txt') bytes='User-agent: *\nAllow: /\nSitemap: https://www.teacherandstudentbooks.com/sitemap.xml\n';
    await writeFile(target,bytes);
  }
}
await copy(); await rename(output,'dist');
