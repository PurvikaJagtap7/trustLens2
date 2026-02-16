# Firestore Security Rules

Copy and paste these rules into Firebase Console → Firestore Database → Rules

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    
    // Allow anyone to read cached product data
    match /scrapedProducts/{productId} {
      allow read: if true;
      allow write: if true; // Extension writes anonymously
    }
    
    // User-specific data
    match /users/{userId} {
      allow read, write: if request.auth != null && request.auth.uid == userId;
      
      match /savedSellers/{sellerId} {
        allow read, write: if request.auth != null && request.auth.uid == userId;
      }
      
      match /preferences/{docId} {
        allow read, write: if request.auth != null && request.auth.uid == userId;
      }
      
      match /alertPreferences/{docId} {
        allow read, write: if request.auth != null && request.auth.uid == userId;
      }
      
      match /alerts/{alertId} {
        allow read, write: if request.auth != null && request.auth.uid == userId;
      }
    }
  }
}
```

## Instructions

1. Go to [Firebase Console](https://console.firebase.google.com/)
2. Select project: `digital-trust-score`
3. Navigate to Firestore Database → Rules tab
4. Replace existing rules with the code above
5. Click "Publish"
