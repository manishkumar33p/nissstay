# StayNest CRM – Updated Package (30 Nov 2026)

## क्या बदला है
- Super Admin account list में search और clearer account metrics.
- Booking create form में Aadhaar Front और Back के optional uploads.
- Aadhaar upload JPG/PNG/PDF, अधिकतम 5 MB प्रति फाइल.
- Aadhaar files public download URLs के बजाय private Firebase Storage paths के रूप में booking record में रखी जाती हैं.
- Cloud Functions में Owner/Employee creation failure के वास्तविक कारण के लिए structured logs.
- `storage.rules` जोड़े गए हैं.

## जरूरी Deployment
1. पहले मौजूदा project का backup रखें.
2. ZIP से project files replace/merge करें; `src/firebase.js` में Firebase project configuration वही रहेगी.
3. Firebase Console > Storage में bucket initialize होना चाहिए.
4. Storage > Rules में `storage.rules` publish करें.
5. Functions deploy करें: `firebase deploy --only functions`
6. Storage Rules deploy करें: `firebase deploy --only storage`
7. Firestore Rules को इस package से deploy न करें; production rules की समीक्षा के बिना overwrite न करें.
8. `npm install`, `npm start`; फिर `npm run build`.

## Aadhaar privacy
Aadhaar optional है, booking के लिए required नहीं. केवल guest की सहमति और वास्तविक जरूरत पर अपलोड करें. Files company-scoped Storage path में रखी जाती हैं. इस build में document preview/download UI नहीं है; केवल private path booking record में save होता है. Aadhaar जैसी संवेदनशील जानकारी के लिए access control, retention/deletion policy और applicable legal requirements लागू करें.

## Owner creation error
Owner creation failure अब Cloud Functions logs में original error code/message दर्ज करेगा. Firebase Console > Functions > createOwnerAccount > Logs में latest error देखें. Tokens, private keys या Aadhaar files साझा न करें.
