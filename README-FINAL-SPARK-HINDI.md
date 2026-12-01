# StayNest – Free Spark Plan

यह पैकेज 30-Nov-2026 के StayNest source को आधार बनाकर तैयार किया गया है। मौजूदा पेज/मॉड्यूल और स्टाइल को यथासंभव जस का तस रखा गया है।

## बदले गए हिस्से
- Cloud Functions पर निर्भर Owner/Employee account creation को Firebase Auth के secondary app + Firestore से चलाया गया है (Spark compatible).
- Booking और Employee forms में optional 12-digit Aadhaar input है। सुरक्षा के लिए पूरा Aadhaar नंबर सेव नहीं होता; केवल पहले 4 और आखिरी 4 अंक सेव होते हैं और UI में `1234-XXXX-5678` दिखते हैं।
- Employee ID `EMP-XXXXXX`, Aadhaar masked value और Active/Inactive status Employee table में दिखते हैं।
- Dashboard में Team Members count और Recent Bookings में masked Aadhaar दिखता है।
- Firebase deploy config से Functions/Storage deploy entries हटाई गई हैं; केवल Firestore Rules deploy होंगे।

## Setup
1. `npm install`
2. `npm run build`
3. `firebase deploy --only firestore:rules --project hotel-26cfc`
4. `npm start`

पुराने project folder को backup के रूप में रखें। यह source ZIP 30-Nov baseline से बना है; live deploy से पहले Firebase Auth/Firestore में test owner, employee, booking create/status tests करना जरूरी है।
