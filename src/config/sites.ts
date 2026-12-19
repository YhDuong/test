/**
 * 站点配置 — 与后端 SiteConfigService 保持同步。
 * 后端: SmartEvidence/src/main/java/com/smartevidence/service/SiteConfigService.java
 */
export interface SiteOption {
  siteCode: string      // 后端 key，如 "Chongqing"
  countryCode: string   // "CN" | "BR"
  languageCode: string  // "zh" | "pt"
  currencyCode: string  // "CNY" | "BRL"
  siteName: string      // 显示名，如 "RBHP Chongqing"
}

export const SITES: SiteOption[] = [
  { siteCode: 'Sgh - (UAES) - Shanghai', countryCode: 'CN', languageCode: 'zh', currencyCode: 'CNY', siteName: 'UAES Shanghai' },
  { siteCode: 'Chongqing',     countryCode: 'CN', languageCode: 'zh', currencyCode: 'CNY', siteName: 'RBHP Chongqing' },
  { siteCode: 'Chengdu',       countryCode: 'CN', languageCode: 'zh', currencyCode: 'CNY', siteName: 'BSH Chengdu' },
  { siteCode: 'WuXi',          countryCode: 'CN', languageCode: 'zh', currencyCode: 'CNY', siteName: 'RBCD WuXi' },
  { siteCode: 'Shanghai',      countryCode: 'CN', languageCode: 'zh', currencyCode: 'CNY', siteName: 'RBCN' },
  { siteCode: 'Nanjing EA',    countryCode: 'CN', languageCode: 'zh', currencyCode: 'CNY', siteName: 'BSH Nanjing EA' },
  { siteCode: 'Nanjing RBAC',  countryCode: 'CN', languageCode: 'zh', currencyCode: 'CNY', siteName: 'RBAC Nanjing' },
  { siteCode: 'Suzhou Plant',  countryCode: 'CN', languageCode: 'zh', currencyCode: 'CNY', siteName: 'Suzhou Manufacturing' },
  { siteCode: 'Campinas',      countryCode: 'BR', languageCode: 'pt', currencyCode: 'BRL', siteName: 'RBLA Campinas' },
]

export function getSiteByCode(siteCode: string): SiteOption | undefined {
  return SITES.find(s => s.siteCode === siteCode)
}
