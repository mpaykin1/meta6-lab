// Shared browser-version policy, identical for CLI and unit callers.
export function checkPlaywright({clientVersion,coreVersion,webkitRevision}){
  if(typeof clientVersion!=='string'||!clientVersion||clientVersion!==coreVersion)
    throw Error('Playwright client/core versions must match');
  if(!Number.isInteger(webkitRevision)||webkitRevision<2371)
    throw Error('WebKit build2371 or newer required: https://github.com/microsoft/playwright/issues/42885');
  return {clientVersion,coreVersion,webkitRevision};
}
