import { NextRequest, NextResponse } from 'next/server'
import { db } from '../../lib/firebase'
import { doc, setDoc } from 'firebase/firestore'

export async function POST(request: NextRequest) {
  try {
    const data = await request.json()
    
    // Validate required fields
    if (!data.productId || !data.sellers || !Array.isArray(data.sellers)) {
      return NextResponse.json(
        { error: 'Invalid data format. Required: productId, sellers[]' },
        { status: 400 }
      )
    }
    
    // Calculate expiry (7 days from now)
    const expiresAt = Date.now() + (7 * 24 * 60 * 60 * 1000)
    
    // Store in Firestore under "scrapedProducts" collection
    await setDoc(
      doc(db, 'scrapedProducts', data.productId),
      {
        productId: data.productId,
        productUrl: data.productUrl,
        marketplace: data.marketplace,
        productTitle: data.productTitle || '',
        sellers: data.sellers,
        reviewTexts: data.reviewTexts || [],
        scrapedAt: new Date().toISOString(),
        expiresAt: expiresAt,
        source: 'extension',
        version: '1.0'
      }
    )
    
    console.log(`✅ Cached product ${data.productId} with ${data.sellers.length} sellers`)
    
    return NextResponse.json({ 
      success: true,
      productId: data.productId,
      sellersCount: data.sellers.length,
      expiresAt: new Date(expiresAt).toISOString()
    })
    
  } catch (error) {
    console.error('Cache seller API error:', error)
    return NextResponse.json(
      { error: 'Failed to cache seller data' },
      { status: 500 }
    )
  }
}
