// Sahip: Öğrenci 3
// Rapor sayfaları için "CSV indir" ve "Yazdır" butonları
import { useAlert } from '../../context/AlertContext';
import { buildCsv } from '../../utils/csvExport';
import './ExportButtons.css';

export default function ExportButtons({ filename, headers, rows }) {
  const { showAlert } = useAlert();

  const handleCsv = () => {
    try {
      const csv = buildCsv(headers, rows);
      // Excel'in UTF-8 algılaması için BOM eklenir.
      const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      showAlert('CSV dosyası indirildi', 'success');
    } catch (err) {
      showAlert(err?.message || 'CSV dosyası oluşturulamadı', 'error');
    }
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="exportbar print-hide">
      <button type="button" className="btn btn--ghost" onClick={handleCsv}>
        CSV indir
      </button>
      <button type="button" className="btn btn--ghost" onClick={handlePrint}>
        Yazdır
      </button>
    </div>
  );
}
