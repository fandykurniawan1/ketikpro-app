import React, { useState } from 'react';
import { Award, Download, User } from 'lucide-react';

interface MiniCertificateCardProps {
  netWpm: number;
  grossWpm: number;
  accuracy: number;
  durationSeconds: number;
  dateTimestamp?: number;
}

const USER_NAME_KEY = 'ketikpro-v2-user-name';

function loadSavedUserName(): string {
  if (typeof localStorage !== 'undefined') {
    try {
      return localStorage.getItem(USER_NAME_KEY) || 'Pelajar Hebat';
    } catch {
      return 'Pelajar Hebat';
    }
  }
  return 'Pelajar Hebat';
}

export const MiniCertificateCard: React.FC<MiniCertificateCardProps> = ({
  netWpm,
  grossWpm,
  accuracy,
  durationSeconds,
  dateTimestamp = Date.now(),
}) => {
  const [userName, setUserName] = useState<string>(loadSavedUserName);
  const [downloaded, setDownloaded] = useState(false);

  const formattedDate = new Date(dateTimestamp).toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  const durationMinutes = Math.max(1, Math.round(durationSeconds / 60));

  const handleNameChange = (value: string) => {
    setUserName(value);
    if (typeof localStorage !== 'undefined') {
      try {
        localStorage.setItem(USER_NAME_KEY, value);
      } catch {
        // Ignore storage error
      }
    }
  };

  const handleDownloadPng = () => {
    const canvas = document.createElement('canvas');
    canvas.width = 1200;
    canvas.height = 680;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Warm cream background gradient
    const bgGrad = ctx.createLinearGradient(0, 0, 1200, 680);
    bgGrad.addColorStop(0, '#fffbf5');
    bgGrad.addColorStop(0.5, '#fff5eb');
    bgGrad.addColorStop(1, '#fef3c7');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, 1200, 680);

    // Soft pastel decorative circles
    ctx.fillStyle = 'rgba(249, 115, 22, 0.08)';
    ctx.beginPath();
    ctx.arc(1080, 110, 180, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(14, 165, 233, 0.07)';
    ctx.beginPath();
    ctx.arc(120, 580, 160, 0, Math.PI * 2);
    ctx.fill();

    // Outer & Inner Certificate Borders
    ctx.strokeStyle = '#ea580c';
    ctx.lineWidth = 10;
    ctx.strokeRect(28, 28, 1144, 624);

    ctx.strokeStyle = '#fb923c';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(46, 46, 1108, 588);

    // Header Title
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ea580c';
    ctx.font = 'bold 26px "Segoe UI", sans-serif';
    ctx.fillText('SERTIFIKAT PENCAPAIAN MENGETIK', 600, 112);

    ctx.fillStyle = '#1e293b';
    ctx.font = 'bold 38px "Segoe UI", sans-serif';
    ctx.fillText('asailmu — Master Mengetik 10 Jari', 600, 164);

    // Divider line
    ctx.strokeStyle = '#fdba74';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(360, 190);
    ctx.lineTo(840, 190);
    ctx.stroke();

    // Subtitle
    ctx.fillStyle = '#475569';
    ctx.font = '22px "Segoe UI", sans-serif';
    ctx.fillText('Diberikan dengan bangga kepada:', 600, 240);

    // Recipient Name
    const displayName = userName.trim() || 'Pelajar Hebat';
    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 54px "Segoe UI", sans-serif';
    ctx.fillText(displayName, 600, 310);

    // Score Metric Boxes
    const boxY = 365;
    const boxW = 240;
    const boxH = 130;
    const boxes = [
      { label: 'NET WPM', value: `${netWpm}`, x: 200, accent: '#ea580c' },
      { label: 'GROSS WPM', value: `${grossWpm}`, x: 480, accent: '#0284c7' },
      { label: 'AKURASI', value: `${accuracy}%`, x: 760, accent: '#059669' },
    ];

    for (const box of boxes) {
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#fed7aa';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(box.x, boxY, boxW, boxH, 20);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = box.accent;
      ctx.font = 'bold 46px monospace';
      ctx.fillText(box.value, box.x + boxW / 2, boxY + 68);

      ctx.fillStyle = '#64748b';
      ctx.font = 'bold 18px "Segoe UI", sans-serif';
      ctx.fillText(box.label, box.x + boxW / 2, boxY + 104);
    }

    // Footer Date & Duration
    ctx.fillStyle = '#475569';
    ctx.font = '20px "Segoe UI", sans-serif';
    ctx.fillText(
      `Tes Kecepatan ${durationMinutes} Menit · Diterbitkan pada ${formattedDate}`,
      600,
      555
    );

    ctx.fillStyle = '#ea580c';
    ctx.font = 'bold 18px "Segoe UI", sans-serif';
    ctx.fillText('KetikPro · Konsistensi 10 Jari Membangun Keahlian Sejati', 600, 595);

    const url = canvas.toDataURL('image/png');
    const link = document.createElement('a');
    link.download = `sertifikat-asailmu-${netWpm}wpm.png`;
    link.href = url;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    setDownloaded(true);
    window.setTimeout(() => setDownloaded(false), 2600);
  };

  return (
    <div
      className="rounded-3xl border-2 border-amber-400/50 bg-gradient-to-br from-amber-50 via-orange-50/70 to-background dark:from-amber-950/30 dark:via-card dark:to-card p-6 sm:p-8 shadow-lg space-y-5 text-center"
      data-testid="mini-certificate-card"
    >
      <div className="inline-flex items-center gap-2 rounded-full bg-primary/15 px-3.5 py-1 text-xs font-extrabold uppercase tracking-wider text-primary">
        <Award className="h-4 w-4" />
        <span>Sertifikat Mini Pencapaian</span>
      </div>

      <div className="space-y-1">
        <h3 className="text-xl sm:text-2xl font-extrabold text-foreground tracking-tight">
          asailmu — Master Mengetik 10 Jari
        </h3>
        <p className="text-xs text-muted-foreground">
          Isi namamu di bawah ini lalu unduh sertifikat skor dalam format gambar PNG!
        </p>
      </div>

      {/* Editable Name Field */}
      <div className="max-w-sm mx-auto">
        <label className="sr-only" htmlFor="certificate-user-name">
          Nama pada Sertifikat
        </label>
        <div className="relative flex items-center">
          <User className="h-4 w-4 text-muted-foreground absolute left-3.5 pointer-events-none" />
          <input
            id="certificate-user-name"
            type="text"
            value={userName}
            onChange={(e) => handleNameChange(e.target.value)}
            placeholder="Ketik namamu di sini..."
            maxLength={36}
            className="w-full rounded-xl border border-primary/40 bg-card pl-10 pr-4 py-2.5 text-center text-base font-bold text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50"
          />
        </div>
      </div>

      {/* Metrics Badge Strip */}
      <div className="grid grid-cols-3 gap-3 max-w-lg mx-auto">
        <div className="rounded-2xl border border-border bg-card/90 p-3">
          <div className="font-mono text-2xl font-black text-primary">{netWpm}</div>
          <div className="text-[10px] font-bold uppercase text-muted-foreground">Net WPM</div>
        </div>
        <div className="rounded-2xl border border-border bg-card/90 p-3">
          <div className="font-mono text-2xl font-black text-sky-600 dark:text-sky-400">
            {grossWpm}
          </div>
          <div className="text-[10px] font-bold uppercase text-muted-foreground">Gross WPM</div>
        </div>
        <div className="rounded-2xl border border-border bg-card/90 p-3">
          <div className="font-mono text-2xl font-black text-emerald-600 dark:text-emerald-400">
            {accuracy}%
          </div>
          <div className="text-[10px] font-bold uppercase text-muted-foreground">Akurasi</div>
        </div>
      </div>

      <div className="text-xs text-muted-foreground">
        Durasi Tes: <b>{durationMinutes} Menit</b> · Tanggal: <b>{formattedDate}</b>
      </div>

      <div className="pt-1">
        <button
          type="button"
          onClick={handleDownloadPng}
          data-testid="download-certificate-png-btn"
          className="inline-flex items-center gap-2 rounded-2xl bg-primary px-6 py-3 text-sm font-bold text-primary-foreground shadow-md hover:brightness-105 active:scale-95 transition-all cursor-pointer"
        >
          <Download className="h-4 w-4" />
          <span>{downloaded ? 'Sertifikat PNG Diunduh!' : 'Unduh Sertifikat (PNG)'}</span>
        </button>
      </div>
    </div>
  );
};
