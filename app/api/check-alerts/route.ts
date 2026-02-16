import { NextResponse } from 'next/server'
import { db } from '../../lib/firebase'
import { collection, getDocs, query, where, setDoc, doc } from 'firebase/firestore'
import { calculateTrustScore } from '../../lib/trustEngine'
import { getSellerDataForUrl } from '../../lib/dataFetcher'

export async function GET(request: Request) {
  try {
    // Get all users
    const usersSnapshot = await getDocs(collection(db, 'users'))
    
    for (const userDoc of usersSnapshot.docs) {
      const userId = userDoc.id
      
      // Get user's alert preferences
      const prefsSnapshot = await getDocs(
        collection(db, 'users', userId, 'alertPreferences')
      )
      
      if (prefsSnapshot.empty) continue
      
      const prefs = prefsSnapshot.docs[0].data()
      if (!prefs.scoreDropAlert) continue
      
      // Get user's saved sellers
      const savedSellersSnapshot = await getDocs(
        collection(db, 'users', userId, 'savedSellers')
      )
      
      for (const sellerDoc of savedSellersSnapshot.docs) {
        const seller = sellerDoc.data()
        
        if (!seller.productUrl) continue
        
        // Re-fetch current score
        const currentData = await getSellerDataForUrl(seller.productUrl)
        if (currentData.isMockData) continue
        
        const currentSeller = currentData.sellers.find(
          (s: any) => s.name === seller.name
        )
        if (!currentSeller) continue
        
        const currentScore = calculateTrustScore(currentSeller).finalScore
        const oldScore = seller.scoreResult?.finalScore || 0
        
        // Check if score dropped below threshold
        const drop = oldScore - currentScore
        if (drop >= 10 || currentScore < (prefs.alertThreshold || 70)) {
          
          // Create alert
          await setDoc(
            doc(db, 'users', userId, 'alerts', `${seller.sellerId || seller.id}-${Date.now()}`),
            {
              sellerId: seller.sellerId || seller.id,
              sellerName: seller.name,
              type: drop >= 10 ? 'SCORE_DROP' : 'BELOW_THRESHOLD',
              oldScore,
              newScore: currentScore,
              drop,
              severity: drop >= 20 ? 'HIGH' : drop >= 10 ? 'MEDIUM' : 'LOW',
              read: false,
              createdAt: new Date().toISOString()
            }
          )
          
          console.log(`🚨 Alert created for user ${userId}: ${seller.name} dropped from ${oldScore} to ${currentScore}`)
          
          // TODO: Send email/SMS if phoneNumber exists
        }
      }
    }
    
    return NextResponse.json({ success: true, message: 'Alerts checked' })
    
  } catch (error) {
    console.error('Alert check failed:', error)
    return NextResponse.json({ error: 'Failed to check alerts' }, { status: 500 })
  }
}
