import { useRef, useState } from 'react';
import { jsPDF } from 'jspdf';
import { Download, Printer } from 'lucide-react';
import toast from 'react-hot-toast';
import certificateTemplateImg from '@/assets/certificate-template.png';
import { Button, Logo } from '@/components/ui';
import { apiClient } from '@/lib/api-client.js';

function loadImageDataUrl(src) {
  return new Promise((resolve) => {
    if (!src || typeof Image === 'undefined') {
      resolve(null);
      return;
    }
    let settled = false;
    const done = (val) => {
      if (!settled) {
        settled = true;
        resolve(val);
      }
    };
    const timer = setTimeout(() => done(null), 500);
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      clearTimeout(timer);
      try {
        const canvas = document.createElement('canvas');
        canvas.width = img.naturalWidth || img.width || 400;
        canvas.height = img.naturalHeight || img.height || 200;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          done(null);
          return;
        }
        ctx.drawImage(img, 0, 0);
        done(canvas.toDataURL('image/png'));
      } catch {
        done(null);
      }
    };
    img.onerror = () => {
      clearTimeout(timer);
      done(null);
    };
    img.src = src;
  });
}

export function CertificateCard({
  certificate,
  courseId,
  onSignatureSaved,
}) {
  const certificateRef = useRef(null);
  const [typedSignature, setTypedSignature] = useState(
    certificate?.traineeSignature || certificate?.traineeName || ''
  );
  const [savingSig, setSavingSig] = useState(false);
  const [downloading, setDownloading] = useState(false);

  if (!certificate || (certificate.scorePercentage ?? 0) < 80) return null;

  const effectiveCourseId = courseId || certificate.courseId;
  const issuedDate = certificate.issuedAt
    ? new Date(certificate.issuedAt).toLocaleDateString('en-IN', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      })
    : '';

  const handleSaveSignature = async (e) => {
    e.preventDefault();
    const trimmed = typedSignature.trim();
    if (trimmed.length < 2) {
      toast.error('Please enter at least 2 characters for your signature.');
      return;
    }
    setSavingSig(true);
    try {
      const res = await apiClient.patch(`/trainee/certificates/${effectiveCourseId}/signature`, {
        traineeSignature: trimmed,
      });
      toast.success('Signature saved on certificate.');
      onSignatureSaved?.(res.data?.data?.certificate);
    } catch (err) {
      toast.error(err?.response?.data?.error?.message || 'Unable to save signature.');
    } finally {
      setSavingSig(false);
    }
  };

  const handleDownloadPdf = async () => {
    setDownloading(true);
    try {
      const doc = new jsPDF({
        orientation: 'landscape',
        unit: 'mm',
        format: 'a4',
      });
      const pageW = 297;
      const pageH = 210;

      const [templateDataUrl, logoDataUrl, trainerSigDataUrl] = await Promise.all([
        loadImageDataUrl(certificateTemplateImg),
        loadImageDataUrl('/brand/new-capacity-connect-logo.png'),
        loadImageDataUrl(certificate.trainerSignatureUrl),
      ]);

      if (templateDataUrl) {
        // Crop outer 2% margin cleanly
        doc.addImage(templateDataUrl, 'PNG', -6, -4, pageW + 12, pageH + 8);
      } else {
        doc.setFillColor(253, 253, 253);
        doc.rect(0, 0, pageW, pageH, 'F');
      }

      if (logoDataUrl) {
        doc.addImage(logoDataUrl, 'PNG', pageW - 62, 16, 44, 18);
      }

      const contentX = 92;
      const contentCenterX = 186;

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(22);
      doc.setTextColor(28, 31, 41);
      doc.text('CERTIFICATE OF COMPLETION', contentCenterX, 54, { align: 'center' });

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(11);
      doc.setTextColor(92, 98, 113);
      doc.text('This certifies that', contentCenterX, 68, { align: 'center' });

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(24);
      doc.setTextColor(40, 57, 135);
      doc.text(certificate.traineeName || 'Learner', contentCenterX, 84, { align: 'center' });

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(11);
      doc.setTextColor(92, 98, 113);
      doc.text('has successfully completed the competency course', contentCenterX, 96, {
        align: 'center',
      });

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(16);
      doc.setTextColor(28, 31, 41);
      doc.text(certificate.courseTitle || 'Course', contentCenterX, 110, { align: 'center' });

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(11);
      doc.setTextColor(28, 31, 41);
      doc.text(
        `Assessment Score: ${certificate.scorePercentage}%   |   Issued: ${issuedDate}`,
        contentCenterX,
        124,
        { align: 'center' }
      );

      // Bottom-left: Credential ID
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9);
      doc.setTextColor(92, 98, 113);
      doc.text('CREDENTIAL ID', contentX, 170);
      doc.setFont('courier', 'bold');
      doc.setFontSize(10);
      doc.setTextColor(28, 31, 41);
      doc.text(certificate.certificateCode || '', contentX, 176);

      // Bottom-center: Trainee Typed Signature
      doc.setFont('times', 'italic');
      doc.setFontSize(13);
      doc.setTextColor(28, 31, 41);
      doc.text(
        certificate.traineeSignature || certificate.traineeName || '',
        178,
        171,
        { align: 'center' }
      );
      doc.setDrawColor(180, 188, 204);
      doc.line(152, 174, 204, 174);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      doc.setTextColor(92, 98, 113);
      doc.text('Trainee Signature', 178, 179, { align: 'center' });

      // Bottom-right: Trainer Uploaded Signature or fallback text
      if (trainerSigDataUrl) {
        doc.addImage(trainerSigDataUrl, 'PNG', 228, 155, 42, 16);
      } else {
        doc.setFont('times', 'italic');
        doc.setFontSize(12);
        doc.setTextColor(28, 31, 41);
        doc.text(certificate.trainerSignature || certificate.trainerName || '', 249, 171, {
          align: 'center',
        });
      }
      doc.line(222, 174, 276, 174);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      doc.setTextColor(92, 98, 113);
      doc.text(certificate.trainerName || 'Instructor Signature', 249, 179, {
        align: 'center',
      });

      doc.save(`${certificate.certificateCode || 'certificate'}.pdf`);
      toast.success('Certificate PDF downloaded.');
    } catch {
      toast.error('Unable to generate PDF.');
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Certificate-Only Printable Surface */}
      <div
        ref={certificateRef}
        data-testid="certificate-print-area"
        className="relative aspect-[2000/1414] w-full overflow-hidden rounded-[12px] border border-trainee-border bg-white shadow-md"
      >
        <img
          src={certificateTemplateImg}
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full scale-[1.04] object-cover"
        />

        {/* Content positioned in white region away from left gold seal/ribbon */}
        <div className="relative flex h-full flex-col justify-between pl-[29%] pr-[6%] py-[6%]">
          {/* Top-right: Capacity Connect logo */}
          <div className="flex items-start justify-end">
            <Logo variant="full" height={32} padded />
          </div>

          {/* Center body */}
          <div className="my-auto space-y-2 text-center">
            <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-[#283987] sm:text-xs">
              CERTIFICATE OF COMPLETION
            </p>
            <p className="text-xs text-[#5C6271]">This certifies that</p>
            <h3 className="text-xl font-bold text-[#1C1F29] sm:text-3xl">
              {certificate.traineeName}
            </h3>
            <p className="text-xs text-[#5C6271]">has successfully completed</p>
            <p className="text-sm font-bold text-[#283987] sm:text-lg">
              {certificate.courseTitle}
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-1 text-xs text-[#5C6271]">
              <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 font-semibold text-emerald-700">
                {certificate.scorePercentage}%
              </span>
              {issuedDate && <span>Issued {issuedDate}</span>}
            </div>
          </div>

          {/* Bottom row: Credential ID (left), Trainee Signature (center), Trainer Signature (right) */}
          <div className="grid grid-cols-3 items-end gap-3 pt-2 text-[11px]">
            <div className="text-left">
              <p className="text-[9px] font-semibold uppercase tracking-wider text-[#5C6271]">
                Credential ID
              </p>
              <p className="font-mono font-bold text-[#1C1F29]">
                {certificate.certificateCode}
              </p>
            </div>

            <div className="text-center">
              <p className="font-serif italic text-sm text-[#1C1F29]">
                {certificate.traineeSignature || certificate.traineeName}
              </p>
              <div className="mt-0.5 border-t border-[#E3E8F0] pt-0.5 text-[9px] text-[#5C6271]">
                Trainee Signature
              </div>
            </div>

            <div className="text-right">
              {certificate.trainerSignatureUrl ? (
                <img
                  src={certificate.trainerSignatureUrl}
                  alt={`${certificate.trainerName} signature`}
                  className="ml-auto h-8 max-w-[120px] object-contain"
                />
              ) : (
                <p className="font-serif italic text-xs text-[#1C1F29]">
                  {certificate.trainerSignature}
                </p>
              )}
              <div className="mt-0.5 border-t border-[#E3E8F0] pt-0.5 text-[9px] text-[#5C6271]">
                {certificate.trainerName}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Controls excluded from print */}
      <div className="no-print flex flex-col gap-3 rounded-[10px] border border-trainee-border bg-white p-4 sm:flex-row sm:items-end sm:justify-between">
        <form onSubmit={handleSaveSignature} className="flex flex-1 flex-wrap items-end gap-2">
          <div className="min-w-[200px] flex-1">
            <label
              htmlFor="trainee-typed-signature"
              className="block text-xs font-semibold text-trainee-ink"
            >
              Trainee typed signature
            </label>
            <input
              id="trainee-typed-signature"
              type="text"
              value={typedSignature}
              onChange={(e) => setTypedSignature(e.target.value)}
              placeholder="Enter your full name"
              className="mt-1 w-full rounded-[8px] border border-trainee-border px-3 py-1.5 text-sm text-trainee-ink"
            />
          </div>
          <Button type="submit" variant="secondary" size="sm" isLoading={savingSig}>
            Save signature
          </Button>
        </form>

        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => window.print?.()}
          >
            <Printer className="mr-1.5 h-4 w-4" aria-hidden="true" />
            Print Certificate
          </Button>
          <Button
            type="button"
            variant="primary"
            size="sm"
            isLoading={downloading}
            onClick={handleDownloadPdf}
          >
            <Download className="mr-1.5 h-4 w-4" aria-hidden="true" />
            Download Certificate PDF
          </Button>
        </div>
      </div>
    </div>
  );
}
