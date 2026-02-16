import { db } from './firebase'
import { doc, getDoc } from 'firebase/firestore'
import { getMockSellersForProduct } from './mockData'
import { extractProductId, detectMarketplace } from './extractors/amazonExtractor'
import type { SellerData } from './types'

export interface DataFetchResult {
  sellers: SellerData[]
  isMockData: boolean
  isExpired: boolean
  lastUpdated?: string
  source: 'cache' | 'mock' | 'extension'
  productTitle?: string
  coverageMessage: string
  reviewTexts?: string[]
}

export async function getSellerDataForUrl(url: string): Promise<DataFetchResult> {
  const productId = extractProductId(url)
  const marketplace = detectMarketplace(url)
  
  try {
    // 1. Check Firestore cache
    const cachedDoc = await getDoc(doc(db, 'scrapedProducts', productId))
    
    if (cachedDoc.exists()) {
      const data = cachedDoc.data()
      const isExpired = data.expiresAt < Date.now()
      
      if (!isExpired) {
        // Fresh cached data available
        return {
          sellers: data.sellers,
          isMockData: false,
          isExpired: false,
          lastUpdated: data.scrapedAt,
          source: 'cache',
          productTitle: data.productTitle,
          reviewTexts: data.reviewTexts,
          coverageMessage: `✅ Live data • Updated ${getTimeAgo(data.scrapedAt)}`
        }
      } else {
        // Cached data expired but still usable with warning
        return {
          sellers: data.sellers,
          isMockData: false,
          isExpired: true,
          lastUpdated: data.scrapedAt,
          source: 'cache',
          productTitle: data.productTitle,
          reviewTexts: data.reviewTexts,
          coverageMessage: `⚠️ Data outdated • Last updated ${getTimeAgo(data.scrapedAt)} • Install extension for fresh data`
        }
      }
    }
    
  } catch (error) {
    console.error('Error fetching from cache:', error)
  }
  
  // 2. Fall back to mock data
  const mockSellers = getMockSellersForProduct(productId) || []
  
  return {
    sellers: mockSellers,
    isMockData: true,
    isExpired: false,
    source: 'mock',
    coverageMessage: '📊 Demo data • Install TrustLens extension to analyze real sellers'
  }
}

function getTimeAgo(isoDate: string): string {
  const diff = Date.now() - new Date(isoDate).getTime()
  const minutes = Math.floor(diff / 60000)
  const hours = Math.floor(diff / 3600000)
  const days = Math.floor(diff / 86400000)
  
  if (minutes < 60) return `${minutes}m ago`
  if (hours < 24) return `${hours}h ago`
  return `${days}d ago`
}
