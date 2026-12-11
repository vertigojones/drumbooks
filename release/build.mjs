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
const productionMaster = env.VERCEL === '1' && env.VERCEL_ENV === 'production'
  && env.VERCEL_PROJECT_ID === 'prj_zFy6l5mcT6X6BZmwxE4hVwYfxoGu'
  && env.VERCEL_GIT_REPO_ID === '136385698' && env.VERCEL_GIT_COMMIT_REF === 'master'
  && /^[0-9a-f]{40}$/.test(env.VERCEL_GIT_COMMIT_SHA ?? '');
const allowIndex = !acceptanceRequested && productionMaster && env.DRUMBOOKS_INDEXING_APPROVED === 'yes';
// Do not let a first-deployment promotion publish even a noindex copy of the site.
if ((env.VERCEL_ENV && env.VERCEL_ENV !== 'preview' || env.VERCEL === '1' && !env.VERCEL_ENV) && !productionMaster && !privateAcceptance) {
  throw new Error('Production requires the Drum Books master branch or an exact acceptance approval.');
}
const source = 'site', output = await mkdtemp('.drumbooks-output-');
async function copy(dir='') {
  for (const entry of await readdir(path.join(source,dir), {withFileTypes:true})) {
    const rel=path.join(dir,entry.name), target=path.join(output,rel);
    if(entry.name.startsWith('.') || entry.isSymbolicLink()) throw Error('Unexpected entry: '+rel);
    if(entry.isDirectory()){await mkdir(target); await copy(rel);continue;}
    if(!entry.isFile() || !/\.(html|css|js|svg|png|jpg|pdf|xml|txt)$/.test(rel)) throw Error('Unexpected asset: '+rel);
    let bytes=await readFile(path.join(source,rel));
    if (rel.endsWith('index.html')) {
      const footer = 'Drum books by <a href="/author/">Owen Liversidge</a>';
      if (!bytes.toString().includes(footer)) throw Error('Missing publisher footer: '+rel);
      bytes = bytes.toString().replace(footer, footer+' · <a href="/author/#publisher">Publisher &amp; privacy</a>');
    }
    if(allowIndex && rel.endsWith('index.html')) bytes=bytes.toString().replace('content="noindex,nofollow"', 'content="index,follow"');
    if(allowIndex && rel==='robots.txt') bytes='User-agent: *\nAllow: /\nSitemap: https://www.teacherandstudentbooks.com/sitemap.xml\n';
    await writeFile(target,bytes);
  }
}
await copy(); await rename(output,'dist');
