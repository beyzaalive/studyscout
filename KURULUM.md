# StudyScout – Google ile giriş: kurulum (yaklaşık 20 dakika)

Bu klasördeki dosyalar mevcut sayfalarınızın üstüne "Sign in with Google" ekler.
Sayfaların yanına (aynı klasöre) koyun. `girissayfasi.html`, `cafe-status.html` ve `update.html`
bu klasördeki sürümlerle değişti: her birine <head> içinde iki satır eklendi
(`auth.css` ve `auth.js`), `update.html`'in <body> etiketine de `data-require-auth="true"` eklendi.
`style.css` sizde, ona dokunmadım.

## 1. Firebase projesi (Google hesabınızla)
1. https://console.firebase.google.com → "Add project" → ad: StudyScout → Google Analytics'i kapatın → Create.
2. Sol menü **Build → Authentication → Get started → Sign-in method → Google → Enable**.
   Destek e-postası olarak kendi adresinizi seçin → Save.
3. Sol menü **Build → Firestore Database → Create database** → bir konum seçin →
   **Start in production mode** → Create.
4. Firestore içinde **Rules** sekmesi → içeriği silip `firestore.rules` dosyasındaki metni yapıştırın → **Publish**.
5. Sol üstte çark → **Project settings** → "Your apps" → **</> (Web)** → uygulama adı: StudyScout web →
   Register app. Çıkan `firebaseConfig` değerlerini `firebase-config.js` dosyasına yapıştırın.
6. **Authentication → Settings → Authorized domains** listesinde `localhost` olduğundan emin olun (varsayılan olarak vardır).

## 2. Çalıştırma
Sayfalar çift tıklayınca (file://) çalışmaz, çünkü tarayıcı JavaScript modüllerini orada engeller.
Klasörde terminal açıp şunu yazın:

    python -m http.server 5500

Sonra Chrome'da şunu açın: http://localhost:5500/girissayfasi.html

(.exe içinde Google girişi çalışmayabilir. Demoyu ve videoyu bu adresten, tarayıcıda çekin.)

## 3. Testler (rapordaki T1–T5)
İki farklı Google hesabı hazırlayın (A ve B). Her testte ekran görüntüsü alın.
- **T1 İlk giriş:** Hesap A ile "Sign in with Google" → "Account created ✓" yazısı + adınız görünür.
  (Firebase Console → Firestore'da `users` altında yeni kayıt görünür: bunun da görüntüsünü alın.)
- **T2 Dönen kullanıcı:** Update Info sayfasından bir güncelleme paylaşın → Sign out → tekrar A ile girin →
  "Welcome back ✓" yazısı çıkar, My account sayfasında önceki güncelleme durur.
- **T3 İptal:** Sign in → Google penceresini kapatın → sign-in ekranında kırmızı iptal mesajı çıkar, uygulama çökmez.
- **T4 Çıkış:** Sign out → adres çubuğuna `localhost:5500/update.html` yazın → login sayfasına döner.
- **T5 İki kullanıcı:** Hesap B ile girin (hesap seçme ekranında "Use another account") → My account'ta
  A'nın güncellemeleri görünmez, sadece B'ninkiler görünür.

## 4. Güvenlik kontrol listesi
- Kodda "client secret" yok, olmayacak. `firebaseConfig` değerleri proje kimliğidir, şifre değil.
  Yine de ekran görüntülerinde `apiKey` satırını kapatın (maskeleyin).
- Google şifrenizi sadece Google'ın kendi penceresine yazın, kayıtta/ekran görüntüsünde göstermeyin.
- Firestore kuralları (`firestore.rules`) herkesin sadece kendi verisini okumasını sağlar.

## 5. Video planı (2–4 dakika, MP4, 720p, dosya adı: TeamName_HW05_Demo.mp4)
Ekran kaydı için Windows'ta Win+G (Xbox Game Bar) ya da OBS kullanabilirsiniz.
1. (0:00) "We are The Spot Hunters, our product is StudyScout." (takım ve ürün adı ilk saniyelerde)
2. T1: ilk giriş, "Account created".
3. T2: güncelleme paylaş, çıkış yap, tekrar giriş, "Welcome back" + önceki güncelleme.
4. T3: giriş penceresini kapat, hata mesajı.
5. T4: çıkış yap, update.html'i aç, login'e dönsün.
6. T5: ikinci hesapla giriş, kendi verisi dışında bir şey görünmediğini göster.
Her testten önce ne yaptığınızı söyleyin ("Test 3: cancelled sign-in").
