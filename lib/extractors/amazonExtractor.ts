import { getMockSellersForProduct, PRODUCT_MOCK_DATA } from "../mockData"
import type { SellerData } from "../types"

export type Marketplace =
  | "amazon.in"
  | "flipkart.com"
  | "meesho.com"
  | "unknown"

export function detectMarketplace(url: string): Marketplace {
  if (url.includes("amazon.in")) return "amazon.in"
  if (url.includes("flipkart.com")) return "flipkart.com"
  if (url.includes("meesho.com")) return "meesho.com"
  return "unknown"
}

export function extractProductId(url: string): string {
  // Amazon: /dp/XXXXXXXXXX or /gp/product/XXXXXXXXXX
  const amazonMatch = url.match(/\/dp\/([A-Z0-9]{10})/i)
  if (amazonMatch) return amazonMatch[1].toUpperCase()

  const amazonGpMatch = url.match(/\/gp\/product\/([A-Z0-9]{10})/i)
  if (amazonGpMatch) return amazonGpMatch[1].toUpperCase()

  // Flipkart: /p/itm... or pid=XXXXXXXX
  const flipkartMatch = url.match(/pid=([A-Z0-9]+)/i)
  if (flipkartMatch) return flipkartMatch[1].toUpperCase()

  const flipkartPathMatch = url.match(/\/p\/(itm[0-9a-zA-Z]+)/i)
  if (flipkartPathMatch) return flipkartPathMatch[1]

  // Meesho: product ID in URL path
  const meeshoMatch = url.match(/\/(\d{6,})/)
  if (meeshoMatch) return meeshoMatch[1]

  // Fallback: hash the URL for consistent mock data
  return hashUrl(url)
}

function hashUrl(url: string): string {
  let hash = 0
  for (let i = 0; i < url.length; i++) {
    hash = (hash << 5) - hash + url.charCodeAt(i)
    hash = hash & hash
  }
  const productIds = Object.keys(PRODUCT_MOCK_DATA)
  if (!productIds.length) return "UNKNOWN"
  return productIds[Math.abs(hash) % productIds.length]
}

export function getSellersForUrl(url: string): {
  productId: string
  marketplace: Marketplace
  sellers: SellerData[]
} {
  const fullUrl = url.startsWith("http") ? url : `https://${url}`
  const marketplace = detectMarketplace(fullUrl)
  const productId = extractProductId(fullUrl)
  const sellers = getMockSellersForProduct(productId) ?? []

  return { productId, marketplace, sellers }
}

