export type RiskLevel = "LOW" | "MODERATE" | "HIGH"

export type SellerData = {
  sellerId?: string
  name: string
  marketplace?: string
  rating: number
  totalReviews: number
  positivePercent: number
  deliveryScore: number
  returnRate: number
  refundRate: number
  responseTime: number
  yearsActive: number
  disputeCount: number
  ratingVelocity: number
  verifiedRatio: number
  fiveStarPercent: number
  fourStarPercent: number
  threeStarPercent: number
  twoStarPercent: number
  oneStarPercent: number
  isFBA?: boolean
  price?: number
  scoreHistory?: number[]
}

export type SuspiciousReviewFlags = {
  burstDetected: boolean
  tooPositive: boolean
  lowVerifiedRatio: boolean
  genericLanguage: boolean
}

export type TrustScoreResult = {
  finalScore: number
  riskLevel: RiskLevel
  stabilityIndex: number
  reviewAuthenticityScore: number
  deliveryScore: number
  returnScore: number
  responseScore: number
  longevityScore: number
  ratingScore: number
  histogramPattern: {
    pattern: "NORMAL" | "BIMODAL" | "J_CURVE" | "SUSPICIOUS"
    description: string
    riskScore: number
  }
  suspiciousReviewFlags: SuspiciousReviewFlags
  verdict: string
}

