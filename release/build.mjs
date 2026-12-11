// Build into a fresh temporary directory, then publish only approved static types from site/.
import { mkdtemp, readdir, mkdir, readFile, writeFile, rename } from 'node:fs/promises';
import path from 'node:path';
const env = process.env;
const acceptanceRequested = env.DRUMBOOKS_ACCEPT_SHA !== undefined || env.DRUMBOOKS_ARMED_SHA !== undefined;
const privateAcceptance = acceptanceRequested && env.VERCEL === '1' && env.VERCEL_ENV === 'production'
  && env.VERCEL_PROJECT_ID === 'prj_zFy6l5mcT6X6BZmwxE4hVwYfxoGu'
  && env.VERCEL_GIT_REPO_ID === '136385698' && env.VERCEL_GIT_COMMIT_REF === 'codex/drumbooks-rc'
  && /^[0-9a-f]{40}$/.test(env.DRUMBOOKS_ACCEPT_SHA ?? '')
  && env.DRUMBOOKS_ACCEPT_SHA === env.DRUMBOOKS_ARMED_SHA && env.DRUMBOOKS_ACCEPT_SHA === env.VERCEL_GIT_COMMIT_SHA
  && env.DRUMBOOKS_INDEXING_APPROVED === undefined;
if (acceptanceRequested && !privateAcceptance) throw Error('Private acceptance approval does not match this build.');
const allowIndex = !acceptanceRequested && env.VERCEL_ENV === 'production' && env.DRUMBOOKS_INDEXING_APPROVED === 'yes';
// Do not let a first-deployment promotion publish even a noindex copy of the site.
if ((process.env.VERCEL_ENV && process.env.VERCEL_ENV !== 'preview' || process.env.VERCEL === '1' && !process.env.VERCEL_ENV) && !allowIndex && !privateAcceptance) {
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
