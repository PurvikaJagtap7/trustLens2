import { db, collection, doc, getDocs, setDoc } from "./firebase"

export const loadSavedSellers = async (uid: string) => {
  const snapshot = await getDocs(collection(db, "users", uid, "savedSellers"))
  return snapshot.docs.map((d) => ({ id: d.id, ...d.data() }))
}

export const saveSeller = async (uid: string, sellerData: any) => {
  await setDoc(
    doc(db, "users", uid, "savedSellers", sellerData.sellerId || sellerData.id),
    {
      ...sellerData,
      savedAt: new Date().toISOString()
    }
  )
}

