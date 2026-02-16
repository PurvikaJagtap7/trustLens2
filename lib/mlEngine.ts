import * as tf from "@tensorflow/tfjs"

// Training data — basic labeled examples
const FAKE_REVIEWS = [
  "great product highly recommend",
  "amazing quality fast delivery five stars",
  "best purchase ever love it",
  "excellent product value for money",
  "good quality exactly as described",
  "awesome product must buy",
  "perfect condition very happy",
  "super fast delivery great seller",
  "outstanding quality exceeded expectations",
  "brilliant product 100 percent recommend",
  "WOW AMAZING PRODUCT LOVE IT!!!",
  "BEST PURCHASE EVER HIGHLY RECOMMENDED!!!",
  "So happy with this purchase!!!",
  "Excellent!! Will buy again!!",
  "Perfect product fast shipping love"
]

const REAL_REVIEWS = [
  "The sound quality is decent for the price but the bass could be better. Battery life as advertised.",
  "Used it for 3 months now. The left earbud started giving issues after 2 months. Customer support was helpful though.",
  "Good product overall. The fit is comfortable for long use. Noise cancellation works well in office environments.",
  "Packaging was damaged when received but the product itself works fine. Delivery took 4 days instead of 2.",
  "The microphone quality during calls is average. Not great for outdoor use due to wind noise.",
  "Bought this as a gift. Works as expected. The case charges quickly. Would have preferred better ear tips.",
  "Sound quality is good for this price range. The touch controls take some getting used to.",
  "Had to return the first unit due to connectivity issues. Replacement works perfectly. Good after-sales service.",
  "The build feels a bit plasticky but functional. Good enough for daily commute use.",
  "Bass-heavy sound signature. Good for EDM not great for classical. Comfortable fit."
]

// TF-IDF vectorizer
export function tfidf(texts: string[], vocabulary: string[]): number[][] {
  return texts.map((text) => {
    const words = text.toLowerCase().split(/\s+/)
    const wordCount = words.length || 1

    return vocabulary.map((term) => {
      const tfVal = words.filter((w) => w === term).length / wordCount
      const docsWithTerm = texts.filter((t) =>
        t.toLowerCase().includes(term)
      ).length
      const idf = Math.log((texts.length + 1) / (docsWithTerm + 1))
      return tfVal * idf
    })
  })
}

// Build vocabulary from training data
export function buildVocabulary(texts: string[]): string[] {
  const allWords = texts
    .join(" ")
    .toLowerCase()
    .split(/\s+/)
    .filter((w) => w.length > 2)

  const freq: Record<string, number> = {}
  allWords.forEach((w) => {
    freq[w] = (freq[w] || 0) + 1
  })

  return Object.entries(freq)
    .filter(([, count]) => count >= 2)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 100)
    .map(([word]) => word)
}

// Train the model
export async function trainFakeReviewModel(): Promise<{
  model: tf.Sequential
  vocabulary: string[]
}> {
  const allTexts = [...FAKE_REVIEWS, ...REAL_REVIEWS]
  const vocabulary = buildVocabulary(allTexts)

  const X = tfidf(allTexts, vocabulary)
  const y = [
    ...new Array(FAKE_REVIEWS.length).fill(1),
    ...new Array(REAL_REVIEWS.length).fill(0)
  ]

  const xTensor = tf.tensor2d(X)
  const yTensor = tf.tensor1d(y)

  const model = tf.sequential({
    layers: [
      tf.layers.dense({
        inputShape: [vocabulary.length],
        units: 64,
        activation: "relu"
      }),
      tf.layers.dropout({ rate: 0.3 }),
      tf.layers.dense({ units: 32, activation: "relu" }),
      tf.layers.dense({ units: 1, activation: "sigmoid" })
    ]
  })

  model.compile({
    optimizer: tf.train.adam(0.001),
    loss: "binaryCrossentropy",
    metrics: ["accuracy"]
  })

  await model.fit(xTensor, yTensor, {
    epochs: 50,
    batchSize: 8,
    shuffle: true,
    verbose: 0
  })

  return { model, vocabulary }
}

// Classify reviews
export async function classifyReviews(
  reviews: string[],
  model: tf.Sequential,
  vocabulary: string[]
): Promise<{
  flaggedCount: number
  flaggedPercent: number
  suspiciousReviews: string[]
  confidence: "HIGH" | "MEDIUM" | "LOW"
}> {
  if (!reviews.length)
    return {
      flaggedCount: 0,
      flaggedPercent: 0,
      suspiciousReviews: [],
      confidence: "LOW"
    }

  const vectors = tfidf(reviews, vocabulary)
  const xTensor = tf.tensor2d(vectors)
  const predictions = model.predict(xTensor) as tf.Tensor
  const probs = await predictions.data()

  const suspiciousReviews = reviews.filter((_, i) => probs[i] > 0.6)
  const flaggedCount = suspiciousReviews.length
  const flaggedPercent = Math.round((flaggedCount / reviews.length) * 100)

  return {
    flaggedCount,
    flaggedPercent,
    suspiciousReviews,
    confidence:
      reviews.length > 20 ? "HIGH" : reviews.length > 10 ? "MEDIUM" : "LOW"
  }
}

export function detectAnomalies(scoreHistory: number[]): {
  anomalies: {
    index: number
    score: number
    severity: "HIGH" | "MEDIUM" | "LOW"
    description: string
  }[]
  isAnomalous: boolean
} {
  if (scoreHistory.length < 3) return { anomalies: [], isAnomalous: false }

  const mean =
    scoreHistory.reduce((a, b) => a + b, 0) / scoreHistory.length
  const variance =
    scoreHistory.reduce(
      (sum, val) => sum + Math.pow(val - mean, 2),
      0
    ) / scoreHistory.length
  const stdDev = Math.sqrt(variance)

  const anomalies = scoreHistory
    .map((score, index) => {
      const zScore = Math.abs((score - mean) / (stdDev || 1))
      if (zScore > 2) {
        const severity: "HIGH" | "MEDIUM" | "LOW" =
          zScore > 3 ? "HIGH" : zScore > 2.5 ? "MEDIUM" : "LOW"
        const direction = score > mean ? "spike up" : "drop"
        return {
          index,
          score,
          severity,
          description: `Unusual ${direction} detected — score ${score} is ${zScore.toFixed(
            1
          )}σ from average`
        }
      }
      return null
    })
    .filter(Boolean) as {
    index: number
    score: number
    severity: "HIGH" | "MEDIUM" | "LOW"
    description: string
  }[]

  return { anomalies, isAnomalous: anomalies.length > 0 }
}

export function calculateStabilityIndex(scoreHistory: number[]): number {
  if (scoreHistory.length < 2) return 75

  const mean =
    scoreHistory.reduce((a, b) => a + b, 0) / scoreHistory.length
  const variance =
    scoreHistory.reduce(
      (sum, val) => sum + Math.pow(val - mean, 2),
      0
    ) / scoreHistory.length
  const stdDev = Math.sqrt(variance)

  // Low stdDev = high stability
  // stdDev of 0 = 100 stability
  // stdDev of 25 = 0 stability
  const stability = Math.round(
    Math.max(0, Math.min(100, 100 - stdDev * 4))
  )
  return stability
}

export function analyzeRatingDistribution(histogram: {
  fiveStar: number
  fourStar: number
  threeStar: number
  twoStar: number
  oneStar: number
}): {
  pattern: "NORMAL" | "BIMODAL" | "J_CURVE" | "SUSPICIOUS"
  description: string
  riskScore: number
} {
  const { fiveStar, fourStar, threeStar, twoStar, oneStar } = histogram

  // Bimodal: high 5★ AND high 1★ with low middle
  // = competitor fake 1★ + own fake 5★
  if (fiveStar > 55 && oneStar > 15 && threeStar < 10) {
    return {
      pattern: "BIMODAL",
      description:
        "Unusual spike in both 5★ and 1★ ratings — possible fake review war",
      riskScore: 75
    }
  }

  // J-Curve: extremely high 5★, almost no middle ratings
  // = coordinated fake positive campaign
  if (fiveStar > 75 && twoStar < 5 && oneStar < 5 && threeStar < 8) {
    return {
      pattern: "J_CURVE",
      description:
        "Suspiciously high 5★ with almost no negative reviews — possible manipulation",
      riskScore: 80
    }
  }

  // Too perfect: statistically impossible organic distribution
  if (
    Math.abs(fiveStar - 40) < 2 &&
    Math.abs(fourStar - 30) < 2
  ) {
    return {
      pattern: "SUSPICIOUS",
      description: "Statistically unusual distribution pattern detected",
      riskScore: 60
    }
  }

  return {
    pattern: "NORMAL",
    description: "Rating distribution looks organic",
    riskScore: 10
  }
}

