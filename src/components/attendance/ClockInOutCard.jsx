// Sahip: Öğrenci 2 kARYA
// TODO (Öğrenci 2): Clock in/out butonu + canlı sayaç
// Sahip: Öğrenci 2 KARYAAAA///////////
// Clock in/out butonu + canlı sayaç bileşeni

/* ============================================================================
   1) BU DOSYA NEDEN GEREKLİ?
      Çalışanın tek tuşla mesaiye giriş ("Clock In") ve mesaiden çıkış ("Clock Out")
      yapabilmesi ve içerideyken kaç saattir çalıştığını canlı kronometreden görebilmesi için gerekli.

   2) İÇİNDE NE VAR?
      - Saniyeyi `00:00:00` dijital saat görünümüne çeviren `formatTimer` fonksiyonu,
      - Aktif/pasif durum rozeti ("Çalışıyor" / "Mesai Dışında"),
      - Her saniye kendi kendine ilerleyen canlı çalışma sayacı,
      - Giriş ve Çıkış butonları, onay pop-up'ı ve 16 saat güvenlik kilidi var.

   3) HANGİ PROBLEMİ ÇÖZÜYOR?
      - Sayfayı yenilemeye gerek kalmadan geçen süreyi saniye saniye canlı gösteriyor.
      - Yanlışlıkla çıkışa basılmasını `confirm()` onay penceresiyle önlüyor.
      - 16 saatten uzun açık kalan unutulmuş kayıtlarda butonu kilitleyerek sahte mesaiyi önlüyor.

   📚 BU DOSYADA KULLANDIĞIMIZ REACT & JS DERSİ KAVRAMLARI (Hoca Sorarsa):
      - Named Import (`import { useState, useEffect }`) ve Default Export (`export default`).
      - Props & Default Prop (`{ openRecord, onSuccess, clockOutDisabled = false }`).
      - State (`useState`)           : `loading` ve `elapsedSeconds` değiştikçe ekran otomatik yeniden çizilir (re-render).
      - Side Effect (`useEffect`)    : `setInterval` ile saniyede bir çalışan sayaç ve `clearInterval` Cleanup (bellek temizliği).
      - Context & Custom Hooks       : `useAuth()` ile kullanıcıyı, `useAlert()` ile Toast ve Pop-up Modal'ı çekme.
      - Event Handling (`onClick`)   : Buton tıklamalarını `async / await` fonksiyonlarla yönetme.
      - Fragment (`<> ... </>`)      : Fazladan `<div>` oluşturmadan birden çok JSX etiketini gruplama.
      - Conditional Rendering (`? :` ve `&&`): Çalışma durumuna göre farklı arayüz ve buton çizme.
   ============================================================================ */

// [NAMED IMPORT]: React kütüphanesinden State (hafıza) ve Effect (yaşam döngüsü/zamanlayıcı) Hook'larını alıyoruz
import { useState, useEffect } from 'react';
// [NAMED IMPORT - CUSTOM HOOKS]: Prop drilling yapmadan global Context'lerden oturum ve uyarı araçlarını çekiyoruz
import { useAuth } from '../../context/AuthContext';
import { useAlert } from '../../context/AlertContext';
// [NAMED IMPORT]: Servis katmanımızdan veritabanına POST ve PATCH atan fonksiyonları alıyoruz
import { clockIn, clockOut } from '../../services/attendanceService';
import './ClockInOutCard.css';

/**
 * [SAF JS YARDIMCI FONKSİYON]:
 * Toplam saniyeyi (ör: 3665) alıp "01:01:05" (HH:MM:SS) metnine dönüştürür.
 */
function formatTimer(totalSeconds) {
  // Tek haneli sayıların başına '0' ekleyen Arrow Function (ör: 5 -> "05")
  const pad = (n) => String(n).padStart(2, '0');
  // 1 saat = 3600 sn olduğu için 3600'e bölüp tam saati buluyoruz
  const h = Math.floor(totalSeconds / 3600);
  // Saatlerden artan saniyeyi (% 3600) 60'a bölüp tam dakikayı buluyoruz
  const m = Math.floor((totalSeconds % 3600) / 60);
  // 60'a bölümden kalan son değeri saniye olarak alıyoruz
  const s = totalSeconds % 60;
  return `${pad(h)}:${pad(m)}:${pad(s)}`;
}

// ============================================================================
// [DEFAULT EXPORT] + [PROPS & DESTRUCTURING & DEFAULT PROP]:
// Üst bileşen olan `EmployeeDashboard.jsx` bu karta 3 adet prop gönderir:
// 1) `openRecord`       : Açık mesai kaydı nesnesi (yoksa `null` gelir).
// 2) `onSuccess`        : Giriş/çıkış bitince üst sayfanın veriyi yenilemesi için gönderdiği callback fonksiyon.
// 3) `clockOutDisabled` : Kayıt 16 saati aştıysa `true` gelir (gönderilmezse varsayılan `false` olur).
// ============================================================================
export default function ClockInOutCard({ openRecord, onSuccess, clockOutDisabled = false }) {
  // [CONTEXT HOOK - useAuth]: Giriş yapmış kullanıcının bilgilerini (`user.id`) global AuthContext'ten okur
  const { user } = useAuth();
  // [CONTEXT HOOK - useAlert]: Global AlertContext'ten sağ üst bildirim (`showAlert`) ve onay pop-up'ı (`confirm`) alır
  const { showAlert, confirm } = useAlert();

  // [STATE 1 - useState]: API isteği sürerken butonu pasif yapmak ve yazısını "İşleniyor..." yapmak için kullanılır
  const [loading, setLoading] = useState(false);
  // [STATE 2 - useState]: Kronometrede geçen saniyeyi tutar. `setElapsedSeconds` her çağrıldığında React sayacı yeniden çizer!
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  // ==========================================================================
  // [USEEFFECT HOOK & CLEANUP (Temizlik) MANTIĞI]:
  // Bağımlılık dizisinde `[openRecord]` yazılıdır; yani açık kayıt geldiğinde veya kapandığında çalışır.
  // ==========================================================================
  useEffect(() => {
    // Açık kayıt yoksa kronometre kurmadan çık
    if (!openRecord || !openRecord.clockIn) {
      return;
    }

    // Şu anki zaman (`Date.now()`) ile giriş zamanı (`clockIn`) arasındaki farkı saniye olarak hesaplar
    const calcElapsed = () => {
      const start = new Date(openRecord.clockIn).getTime();
      const now = Date.now();
      const diffSecs = Math.max(0, Math.floor((now - start) / 1000));
      // State güncellenir -> React ekrandaki sayacı yeni saniyeyle günceller
      setElapsedSeconds(diffSecs);
    };

    // Sayfa açılır açılmaz 1 saniye beklemeden ilk değeri hemen hesapla
    calcElapsed();
    // Her 1000 ms'de (1 saniye) bir `calcElapsed` fonksiyonunu çalıştıran zamanlayıcı kur
    const intervalId = setInterval(calcElapsed, 1000);

    // [CLEANUP FUNCTION]: Bileşen ekrandan kalktığında (unmount) veya kayıt kapandığında
    // arka plandaki `setInterval`'i durdurur; böylece bellek sızıntısı (memory leak) olmaz!
    return () => clearInterval(intervalId);
  }, [openRecord]);

  // [EVENT HANDLER - ASYNC/AWAIT]: "Giriş Yap" butonuna tıklandığında (`onClick`) çalışır
  const handleClockIn = async () => {
    setLoading(true);
    try {
      // [CRUD -> CREATE]: `attendanceService.clockIn` üzerinden veritabanına `POST /attendance` atar
      await clockIn(user.id);
      // Başarılı olunca sağ üstte yeşil Toast bildirimi gösterir (Rubrik Madde 4: Warning/Alert mekanizması)
      showAlert('Mesaiye giriş yapıldı. İyi çalışmalar!', 'success');
      // Callback prop ile üst sayfaya (Parent) "verileri yeniden çek" haberi gönderir
      if (onSuccess) onSuccess();
    } catch (err) {
      showAlert(err.message || 'Giriş yapılırken bir hata oluştu', 'error');
    } finally {
      setLoading(false);
    }
  };

  // [EVENT HANDLER - ASYNC/AWAIT]: "Çıkış Yap" butonuna tıklandığında (`onClick`) çalışır
  const handleClockOut = async () => {
    // 16 saat kilidi aktifse hiçbir işlem yapma
    if (clockOutDisabled) return;

    // [POP-UP MODAL ONAYI]: `window.confirm` yerine kendi Modal bileşenimizi açar, kullanıcı yanıt verene kadar `await` ile bekler
    const ok = await confirm({
      title: 'Mesaiden Çıkış Yap',
      message: 'Mesaiden çıkış yapmak istediğinize emin misiniz?',
      confirmText: 'Çıkış Yap',
      cancelText: 'Vazgeç',
      danger: true,
    });

    // Kullanıcı "Vazgeç" dediyse (`ok === false`) işlemi durdur
    if (!ok) return;

    setLoading(true);
    try {
      // [CRUD -> UPDATE]: `attendanceService.clockOut` üzerinden `PATCH /attendance/:id` ile çıkış saatini yazar
      await clockOut(openRecord.id);
      showAlert('Mesaiden başarıyla çıkış yapıldı.', 'success');
      if (onSuccess) onSuccess();
    } catch (err) {
      // İkinci sekmeden tekrar çıkış denendiyse hatayı göster ve ekranı güncel duruma senkronla
      showAlert(err.message || 'Çıkış yapılırken bir hata oluştu', 'error');
      if (onSuccess) onSuccess();
    } finally {
      setLoading(false);
    }
  };

  // Türetilmiş durum (Derived State): `openRecord` varsa `true` (çalışıyor), yoksa `false` (mesai dışında)
  const isWorking = Boolean(openRecord);

  return (
    <div className="card clock-card">
      {/* ÜST BAŞLIK VE DİNAMİK SINIFLI (`className`) DURUM ROZETİ */}
      <div className="clock-card__header">
        <h3>Çalışma Durumu</h3>
        <span
          className={`clock-card__badge ${isWorking ? 'clock-card__badge--active' : 'clock-card__badge--inactive'
            }`}
        >
          <span className="clock-card__dot" />
          {isWorking ? 'Çalışıyor' : 'Mesai Dışında'}
        </span>
      </div>

      {/* ORTA BÖLÜM: [CONDITIONAL RENDERING (`? :`)] ve [REACT FRAGMENT (`<>...</>`)]
          `isWorking` true ise fazladan `<div>` eklemeden Fragment içinde sayacı ve giriş saatini çizer. */}
      <div className="clock-card__body">
        {isWorking ? (
          <>
            <div className="clock-card__timer">{formatTimer(elapsedSeconds)}</div>
            <div className="clock-card__meta">
              Giriş: {new Date(openRecord.clockIn).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })}
            </div>
          </>
        ) : (
          <div className="muted">Şu anda aktif bir çalışma kaydınız bulunmuyor.</div>
        )}
      </div>

      {/* ALT BÖLÜM: Duruma göre Çıkış Yap veya Giriş Yap butonu (`disabled` ve `onClick` prop'larıyla) */}
      <div className="clock-card__actions">
        {isWorking ? (
          <>
            <button
              type="button"
              className="btn clock-card__btn"
              onClick={handleClockOut}
              disabled={loading || clockOutDisabled}
            >
              {loading ? 'İşleniyor...' : 'Çıkış Yap (Clock Out)'}
            </button>
            {/* [CONDITIONAL RENDERING (`&&`)]: Yalnızca 16 saat kilidi aktifken alt uyarı yazısını gösterir */}
            {clockOutDisabled && (
              <p className="muted clock-card__note">
                Bu kayıt çok uzun süredir açık. Kapatılması için yöneticinize başvurun.
              </p>
            )}
          </>
        ) : (
          <button
            type="button"
            className="btn clock-card__btn"
            onClick={handleClockIn}
            disabled={loading}
          >
            {loading ? 'İşleniyor...' : 'Giriş Yap (Clock In)'}
          </button>
        )}
      </div>
    </div>
  );
}
