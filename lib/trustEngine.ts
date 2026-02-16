import { analyzeRatingDistribution, calculateStabilityIndex } from "./mlEngine"
import type { SellerData, TrustScoreResult, RiskLevel } from "./types"

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value))
}

function getRiskLevel(score: number): RiskLevel {
  if (score >= 80) return "LOW"
  if (score >= 60) return "MODERATE"
  return "HIGH"
}

function buildVerdict(score: number, risk: RiskLevel): string {
  if (risk === "LOW")
    return "This seller looks reliable for most purchases. Reviews, delivery and history appear healthy."
  if (risk === "MODERATE")
    return "This seller is acceptable but shows some risk signals. Prefer trusted fulfillment and keep alerts on."
  return "This seller shows multiple red flags. Consider choosing a more trusted seller for important purchases."
}

export function calculateTrustScore(sellerData: SellerData): TrustScoreResult {
  // 1. Review Authenticity Score (25%)
  let reviewAuth = sellerData.positivePercent || 80
  if (sellerData.positivePercent > 97) reviewAuth -= 20 // Too positive
  if (sellerData.ratingVelocity > 200) reviewAuth -= 15 // Review burst
  if ((sellerData.verifiedRatio || 0.7) < 0.5) reviewAuth -= 15 // Low verified
  if (sellerData.disputeCount > 5)
    reviewAuth -= sellerData.disputeCount * 2

  const histogramRisk = analyzeRatingDistribution({
    fiveStar: sellerData.fiveStarPercent || 50,
    fourStar: sellerData.fourStarPercent || 25,
    threeStar: sellerData.threeStarPercent || 12,
    twoStar: sellerData.twoStarPercent || 7,
    oneStar: sellerData.oneStarPercent || 6
  })
  reviewAuth -= histogramRisk.riskScore * 0.3
  reviewAuth = clamp(reviewAuth, 0, 100)

  // 2. Delivery Score (20%)
  const baseDelivery = clamp(sellerData.deliveryScore || 80, 0, 100)
  const deliveryScore = sellerData.isFBA
    ? clamp(baseDelivery + 10, 0, 100)
    : baseDelivery

  // 3. Return & Refund Score (15%)
  const returnScore = clamp(
    100 -
      sellerData.returnRate * 2 -
      sellerData.refundRate * 1.5,
    0,
    100
  )

  // 4. Responsiveness (15%)
  const responseScore =
    sellerData.responseTime <= 2
      ? 100
      : sellerData.responseTime <= 6
      ? 85
      : sellerData.responseTime <= 12
      ? 70
      : sellerData.responseTime <= 24
      ? 50
      : sellerData.responseTime <= 48
      ? 30
      : 10

  // 5. Longevity (10%)
  const longevityScore = clamp(sellerData.yearsActive * 20, 0, 100)

  // 6. Overall Rating (15%)
  const ratingScore = clamp((sellerData.rating / 5) * 100, 0, 100)

  const finalScore = Math.round(
    reviewAuth * 0.25 +
      deliveryScore * 0.2 +
      returnScore * 0.15 +
      responseScore * 0.15 +
      longevityScore * 0.1 +
      ratingScore * 0.15
  )

  const stabilityIndex = calculateStabilityIndex(
    sellerData.scoreHistory || [finalScore]
  )

  const riskLevel = getRiskLevel(finalScore)

  const suspiciousReviewFlags = {
    burstDetected: sellerData.ratingVelocity > 200,
    tooPositive: sellerData.positivePercent > 97,
    lowVerifiedRatio: (sellerData.verifiedRatio || 0.7) < 0.5,
    genericLanguage: false
  }

  const verdict = buildVerdict(finalScore, riskLevel)

  return {
    finalScore,
    riskLevel,
    stabilityIndex,
    reviewAuthenticityScore: reviewAuth,
    deliveryScore,
    returnScore,
    responseScore,
    longevityScore,
    ratingScore,
    histogramPattern: histogramRisk,
    suspiciousReviewFlags,
    verdict
  }
}

