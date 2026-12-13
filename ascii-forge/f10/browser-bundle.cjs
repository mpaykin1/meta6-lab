// QA metadata only. A browser bundle revision does not establish game acceptance.
const {readFileSync}=require('node:fs'),path=require('node:path'),{createRequire}=require('node:module');
function browserBundle(client='playwright'){
  const entry=require.resolve(client),resolve=createRequire(entry);
  const clientPackage=resolve.resolve(client.endsWith('playwright-core')?'playwright-core/package.json':'playwright/package.json');
  const corePackage=resolve.resolve('playwright-core/package.json');
  const read=p=>JSON.parse(readFileSync(p,'utf8'));
  const manifest=read(path.join(path.dirname(corePackage),'browsers.json'));
  return {platform:process.platform,clientVersion:read(clientPackage).version,coreVersion:read(corePackage).version,
    manifestBrowsers:manifest.browsers.filter(b=>['chromium','webkit'].includes(b.name)).map(({name,revision,browserVersion})=>({name,revision,browserVersion}))};
}
function phoneViewport(value='390x844'){
  if(!['390x844','844x390'].includes(value))throw Error('F10_VIEWPORT must be 390x844 or 844x390');
  const [width,height]=value.split('x').map(Number);return {width,height};
}
module.exports={browserBundle,phoneViewport};
