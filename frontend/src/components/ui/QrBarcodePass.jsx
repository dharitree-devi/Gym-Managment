import React, { useEffect, useMemo, useState } from 'react';
import QRCode from 'qrcode';
import { Download, Printer, QrCode, Barcode } from 'lucide-react';
import Button from './Button';

/**
 * Standard Code-128B encoding table (ISO/IEC 15417) for 1D Barcode SVG generation.
 * Encodes printable ASCII 32..127 into crisp scannable bar/space widths.
 */
const CODE128_PATTERNS = [
  '212222','222122','222221','121223','121322','131222','122213','122312','132212','221213',
  '221312','231212','112232','122132','122231','113222','123122','123221','223211','221132',
  '221231','213212','223112','312131','311222','321122','321221','312212','322112','322211',
  '212123','212321','232121','111323','131123','131321','112313','132113','132311','211313',
  '231113','231311','112133','112331','132131','113123','113321','133121','313121','211331',
  '231131','213113','213311','213131','311123','311321','331121','312113','312311','332111',
  '314111','221411','431111','111224','111422','121124','121421','141122','141221','112214',
  '112412','122114','122411','142112','142211','241211','221114','413111','241112','134111',
  '111242','121142','121241','114212','124112','124211','411212','421112','421211','212141',
  '214121','412121','111143','111341','131141','114113','114311','411113','411311','113141',
  '114131','311141','411131','211412','211214','211232','2331112',
];

function encodeCode128B(text) {
  const safe = (text || 'JOVIX').slice(0, 36);
  const codes = [104]; // Start Code B
  let checksum = 104;
  for (let i = 0; i < safe.length; i += 1) {
    const code = Math.max(0, Math.min(95, safe.charCodeAt(i) - 32));
    codes.push(code);
    checksum += code * (i + 1);
  }
  codes.push(checksum % 103);
  codes.push(106); // Stop

  const bars = [];
  let x = 8;
  codes.forEach((c) => {
    const pattern = CODE128_PATTERNS[c] || CODE128_PATTERNS[0];
    for (let j = 0; j < pattern.length; j += 1) {
      const w = Number(pattern[j]) * 1.6;
      if (j % 2 === 0) {
        bars.push({ x, w });
      }
      x += w;
    }
  });
  return { bars, totalWidth: x + 8, label: safe };
}

export default function QrBarcodePass({
  token,
  memberName,
  memberCode,
  gymName,
  expiresAt,
  isExpired = false,
}) {
  const [mode, setMode] = useState('both'); // 'qr' | 'barcode' | 'both'
  const [qrDataUrl, setQrDataUrl] = useState('');

  useEffect(() => {
    let mounted = true;
    if (!token) {
      setQrDataUrl('');
      return;
    }
    QRCode.toDataURL(token, {
      width: 240,
      margin: 2,
      color: {
        dark: '#14263D',
        light: '#FFFFFF',
      },
      errorCorrectionLevel: 'M',
    })
      .then((url) => {
        if (mounted) setQrDataUrl(url);
      })
      .catch(() => {
        if (mounted) setQrDataUrl('');
      });
    return () => {
      mounted = false;
    };
  }, [token]);

  // Barcode uses concise member pass key (or jti) so 1D scanners read cleanly
  const barcodePayload = useMemo(() => {
    if (!token) return '';
    const parts = token.split('.');
    return parts.length >= 3 ? parts.slice(0, 3).join('-') : token;
  }, [token]);

  const barcode = useMemo(() => encodeCode128B(barcodePayload), [barcodePayload]);

  const handleDownloadQr = () => {
    if (!qrDataUrl) return;
    const a = document.createElement('a');
    a.href = qrDataUrl;
    a.download = `${memberCode || 'member'}-attendance-qr.png`;
    a.click();
  };

  if (!token) return null;

  return (
    <div className="space-y-3">
      {/* Mode Switcher */}
      <div className="flex items-center justify-between gap-2 bg-[#F8FAFC] p-1 rounded-interactive border border-[#E2E8F0]">
        <button
          type="button"
          onClick={() => setMode('both')}
          className={`flex-1 py-1.5 px-2 rounded text-[11px] font-bold transition ${
            mode === 'both' ? 'bg-[#14263D] text-white shadow-xs' : 'text-slate-600 hover:text-[#14263D]'
          }`}
        >
          QR + Barcode
        </button>
        <button
          type="button"
          onClick={() => setMode('qr')}
          className={`flex-1 py-1.5 px-2 rounded text-[11px] font-bold inline-flex items-center justify-center gap-1 transition ${
            mode === 'qr' ? 'bg-[#14263D] text-white shadow-xs' : 'text-slate-600 hover:text-[#14263D]'
          }`}
        >
          <QrCode className="w-3.5 h-3.5" />
          QR Only
        </button>
        <button
          type="button"
          onClick={() => setMode('barcode')}
          className={`flex-1 py-1.5 px-2 rounded text-[11px] font-bold inline-flex items-center justify-center gap-1 transition ${
            mode === 'barcode' ? 'bg-[#14263D] text-white shadow-xs' : 'text-slate-600 hover:text-[#14263D]'
          }`}
        >
          <Barcode className="w-3.5 h-3.5" />
          Barcode
        </button>
      </div>

      {/* Digital Member Pass Card */}
      <div
        className={`rounded-card border-2 overflow-hidden transition ${
          isExpired ? 'border-red-200 opacity-60' : 'border-[#14263D]/20'
        }`}
      >
        <div className="bg-gradient-to-r from-[#14263D] to-[#0F766E] px-4 py-2.5 text-white flex items-center justify-between">
          <div className="min-w-0">
            <p className="text-[10px] uppercase tracking-wider text-teal-200 font-bold truncate">
              {gymName || 'Jovix Gym'} · Entry Pass
            </p>
            <p className="text-xs font-extrabold truncate">
              {memberName} {memberCode ? `(${memberCode})` : ''}
            </p>
          </div>
          <span className="text-[10px] font-mono bg-white/15 px-2 py-0.5 rounded-full">
            {isExpired ? 'EXPIRED' : 'ACTIVE'}
          </span>
        </div>

        <div className="bg-white p-4 flex flex-col items-center gap-4">
          {(mode === 'both' || mode === 'qr') && qrDataUrl && (
            <div className="p-2.5 bg-white rounded-card border border-[#E2E8F0] shadow-xs">
              <img
                src={qrDataUrl}
                alt={`QR attendance pass for ${memberName}`}
                className="w-40 h-40 object-contain"
              />
            </div>
          )}

          {(mode === 'both' || mode === 'barcode') && (
            <div className="w-full pt-2 border-t border-dashed border-[#E2E8F0] flex flex-col items-center">
              <svg
                viewBox={`0 0 ${barcode.totalWidth} 56`}
                className="w-full max-w-[260px] h-14 bg-white"
                role="img"
                aria-label={`Barcode ${barcode.label}`}
              >
                <rect x="0" y="0" width={barcode.totalWidth} height="56" fill="#FFFFFF" />
                {barcode.bars.map((b, i) => (
                  <rect key={i} x={b.x} y="4" width={b.w} height="38" fill="#14263D" />
                ))}
                <text
                  x={barcode.totalWidth / 2}
                  y="53"
                  textAnchor="middle"
                  fontSize="8.5"
                  fontFamily="monospace"
                  fontWeight="bold"
                  fill="#475569"
                >
                  {barcode.label}
                </text>
              </svg>
            </div>
          )}

          {expiresAt && (
            <p className="text-[10px] text-slate-400">
              Valid until {new Date(expiresAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
            </p>
          )}
        </div>
      </div>

      {/* Actions */}
      <div className="grid grid-cols-2 gap-2">
        <Button size="sm" variant="secondary" icon={Download} onClick={handleDownloadQr} disabled={!qrDataUrl}>
          Save QR PNG
        </Button>
        <Button size="sm" variant="secondary" icon={Printer} onClick={() => window.print()}>
          Print Pass
        </Button>
      </div>
    </div>
  );
}
