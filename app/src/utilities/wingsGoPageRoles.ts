export const WINGSGO_INTRODUCTION_PATH = '/ve-wingsgo'

// Keep the original CMS records and version history as the editorial sources.
export const getWingsGoSourcePath = (siteCode: string, publicPath: string): string => {
  if (siteCode !== 'wings-go') return publicPath
  if (publicPath === '/') return '/tour'
  if (publicPath === WINGSGO_INTRODUCTION_PATH) return '/'
  return publicPath
}

export const getWingsGoPublicPath = (siteCode: string, sourcePath: string): string => {
  if (siteCode !== 'wings-go') return sourcePath
  if (sourcePath === '/tour') return '/'
  if (sourcePath === '/') return WINGSGO_INTRODUCTION_PATH
  return sourcePath
}
