# AI Email Assistant — Chrome Extension Kurulum

## 1. manifest.json'a Client ID ekle

Google Cloud Console → APIs & Services → Credentials →
OAuth 2.0 Client ID'nin yanındaki kopyala simgesine tıkla.

manifest.json dosyasını aç, şu satırı bul:
```
"client_id": "BURAYA_GOOGLE_CLOUD_CLIENT_ID_YAZ.apps.googleusercontent.com"
```
Kopyaladığın ID'yi yapıştır, kaydet.

## 2. Chrome'a yükle

1. Chrome'da `chrome://extensions` adresini aç
2. Sağ üstten **Geliştirici modu**nu aç (toggle)
3. **Paketlenmemiş öğe yükle** butonuna tıkla
4. Bu klasörü seç (`gmail-ai-extension/`)
5. Extension yüklendi ✅

## 3. Gmail'i aç

1. `mail.google.com` adresine git
2. Sağ üstte extension ikonuna tıkla
3. İlk açılışta Gemini API key'ini gir
4. **Mailleri Çek** — Google hesabını seçmeni isteyecek, izin ver
5. Hazır! 🎉

## Kullanım

- **Listede mail** → tıkla → detay açılır
- **Analiz Et** → kategori / önem / özet / aksiyon gösterir
- **Generate Reply** → AI cevap taslağı üretir → düzenle → kopyala

## Notlar

- Analizler Chrome'un local storage'ına kaydedilir,
  bir daha analiz etmene gerek kalmaz.
- Gemini API key'ini değiştirmek için ⚙ butonuna tıkla.
- Backend / terminal / Streamlit gerekmez.
