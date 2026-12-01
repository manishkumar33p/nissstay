# StayNest Hotel & PG CRM – Firebase Production Setup

इस अपडेट में मूल Dashboard, modules, component folders और मौजूदा CSS/design को बनाए रखा गया है। Login, account creation, data storage और password reset को Firebase पर migrate किया गया है। पुराने localStorage demo credentials अब production login के लिए इस्तेमाल नहीं होते।

## 1. Project चलाएँ

```bash
npm install
npm start
```

Production build:

```bash
npm run build
```

`npm install` चलाएँ, `npm ci` नहीं। Firebase dependency जोड़ी गई है और npm install package-lock को आपके सिस्टम पर अपडेट करेगा।

## 2. Firebase Console में एक बार setup

Firebase project: `hotel-26cfc`

1. Firebase Console में Authentication → Sign-in method खोलें।
2. Email/Password provider Enable करें।
3. Authentication → Settings → Authorized domains में अपनी live website का domain जोड़ें। Local testing के लिए `localhost` भी मौजूद होना चाहिए।
4. Firestore Database बनाएं (Production mode) और region उपलब्धता/अपनी जरूरत के अनुसार चुनें।
5. नीचे दिए गए `firestore.rules` deploy करें।

## 3. Super Admin account बनाना (एक बार)

1. Firebase Console → Authentication → Users → Add user चुनें।
2. Email `manishkumar33p@gmail.com` रखें और वही मजबूत password सेट करें जो आपने Super Admin के लिए चुना है। Password को source code, GitHub या इस ZIP में नहीं रखा गया है।
3. बने हुए user का UID कॉपी करें।
4. Firestore → Data में `users` नाम की collection बनाएं। उस UID को document ID बनाकर ये fields जोड़ें:

| Field | Type | Value |
|---|---|---|
| email | string | manishkumar33p@gmail.com |
| role | string | superadmin |
| status | string | Active |

Document ID Authentication user का exact UID होना चाहिए। यही mapping Super Admin authorization है।

## 4. Cloud Functions और Firestore Rules deploy करें

Owner/Employee account को सुरक्षित रूप से बनाना और disable करना server-side Cloud Functions से होता है। इसके लिए Firebase project को **Blaze (pay-as-you-go) plan** पर होना जरूरी हो सकता है; Cloud Functions deploy करने से पहले Firebase Console में billing और required APIs की स्थिति जांचें। उपयोग के अनुसार charges लग सकते हैं।

अपने computer में Firebase CLI install/login करें:

```bash
npm install -g firebase-tools
firebase login
firebase use --add
```

Project ID `hotel-26cfc` चुनें। फिर project folder से:

```bash
cd functions
npm install
cd ..
firebase deploy --only firestore:rules,functions
```

Functions `asia-south1` region में deploy होंगी।

## 5. Login और password reset flow

- Super Admin: ऊपर बनाए गए Firebase email/password से Super Admin tab में login करें।
- Owner: Super Admin → Create Owner Account में owner का email अनिवार्य रूप से भरें। Owner account बनेगा और Firebase password setup/reset link भेजेगा। Owner login email और उस email पर set किया गया password इस्तेमाल करेगा।
- Employee: Owner → Employees → Create Employee Login में employee का email भरें। Employee account बनेगा और password setup/reset link जाएगा।
- Owner और Employee दोनों login page के **Forgot Password? Send reset link** से बाद में भी reset email मंगा सकते हैं।
- Password Firebase Authentication में रहता है; CRM Firestore में plain-text password save नहीं करता।
- Deactivated Owner/Employee का Firebase account disable और profile status inactive होता है।

## 6. Data और security

- Company data `companies/{ownerUid}` document में रहता है।
- Login profiles `users/{uid}` में रहते हैं।
- Owner/Employee को केवल अपने Owner tenant का company data access मिलता है।
- Account creation/status changes Cloud Functions के माध्यम से server-side validate होते हैं।
- Firestore rules user profile से role/status/tenant membership जांचते हैं।

## 7. Live करने से पहले जरूरी checklist

- [ ] Super Admin Authentication user बनाया और matching `users/{UID}` profile document जोड़ा।
- [ ] Email/Password provider enable किया।
- [ ] Live domain Authorized domains में जोड़ा।
- [ ] Firestore rules और Cloud Functions deploy किए।
- [ ] `npm run build` सफल हुआ।
- [ ] Test owner और employee accounts बनाए; दोनों के reset emails जांचे।
- [ ] अलग-अलग दो owners बनाकर पुष्टि की कि वे एक-दूसरे का data नहीं देख सकते।

**महत्वपूर्ण:** ZIP में दिया गया Firebase web config browser application config है, admin credential नहीं। इसे अकेले database access नहीं मिलना चाहिए; वास्तविक सुरक्षा Firestore Rules और Cloud Functions authorization से लागू होती है। Live deployment से पहले ऊपर के सभी steps पूरे करें।
