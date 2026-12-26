# Maya Hesablama

Xaricdən gətirilən avtomobil ehtiyat hissələrinin maya dəyərini hesablayan, anbarı və satışı aparan Windows proqramı. İnternetsiz işləyir (internet yalnız yeniləmə və Mərkəzi Bank məzənnəsi üçündür), məlumatlar istifadəçinin öz kompüterində saxlanır.

## Quraşdırma

1. **Releases** bölməsindən `Maya-Hesablama-Setup.exe` faylını endirin (Windows 10 və ya 11, 64-bit).
2. Faylı açın. Mavi xəbərdarlıq çıxsa, **More info → Run anyway** basın: proqramın rəqəmsal imzası yoxdur.
3. Masaüstündəki **Maya Hesablama** nişanını açın.

Ehtiyat nüsxə: **Fayl → Ehtiyat nüsxə saxla**.

15% rüsum başlanğıc rəqəmdir. Dəqiq dərəcə malın XİF MN kodundan asılıdır, onu gömrük brokerindən öyrənin.

## Tərtibatçı üçün

- `app/calc.js`: hesablama, `app/index.html` və `app/ui.js`: pəncərə, `main.js`: yaddaş və menyu.
- `app/trade.js`: anbar, satış, alış hesabı. `nusxe.js`: gündəlik nüsxə.
- `lisenziya.js`: lisenziya. `lisenziya.json`-da `publicKey` boşdursa, lisenziya tələb olunmur. Satıcının gizli açarını heç vaxt bura qoymayın.
- `npm ci`, sonra `npm start`; Setup üçün `npm run setup` (Windows-da).
- `main` budağına göndərilən hər dəyişiklik Windows-da yığılır, quraşdırılır və yoxlanır. `package.json`-da versiya artırılanda yeni buraxılış yaranır.
