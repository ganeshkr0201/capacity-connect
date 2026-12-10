import { useRef, useState } from 'react';
import { Trash2, Upload } from 'lucide-react';
import { Button } from '@/components/ui';
import { ProfileModalShell } from './ProfileModalShell.jsx';

const MAX_BYTES = 3 * 1024 * 1024;
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

function cropImageTo4By5Blob(imageUrl, zoom, offsetX, offsetY) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const targetW = 640;
      const targetH = 800;
      const canvas = document.createElement('canvas');
      canvas.width = targetW;
      canvas.height = targetH;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        reject(new Error('Canvas not supported'));
        return;
      }

      const scale = Math.max(targetW / img.width, targetH / img.height) * zoom;
      const drawW = img.width * scale;
      const drawH = img.height * scale;
      const maxShiftX = Math.max(0, (drawW - targetW) / 2);
      const maxShiftY = Math.max(0, (drawH - targetH) / 2);
      const x = (targetW - drawW) / 2 + (offsetX / 100) * maxShiftX;
      const y = (targetH - drawH) / 2 + (offsetY / 100) * maxShiftY;

      ctx.fillStyle = '#EFF2F9';
      ctx.fillRect(0, 0, targetW, targetH);
      ctx.drawImage(img, x, y, drawW, drawH);

      canvas.toBlob(
        (blob) => {
          if (blob) resolve(blob);
          else reject(new Error('Unable to crop image'));
        },
        'image/webp',
        0.9
      );
    };
    img.onerror = () => reject(new Error('Failed to load image'));
    img.src = imageUrl;
  });
}

export function PhotoUploadModal({
  open,
  hasPhoto,
  isUploading,
  onUpload,
  onRemove,
  onClose,
}) {
  const [previewUrl, setPreviewUrl] = useState(null);
  const [zoom, setZoom] = useState(1);
  const [offsetX, setOffsetX] = useState(0);
  const [offsetY, setOffsetY] = useState(0);
  const [error, setError] = useState('');
  const inputRef = useRef(null);

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!ALLOWED_TYPES.includes(file.type)) {
      setError('Only JPG, PNG, or WebP images are allowed.');
      return;
    }
    if (file.size > MAX_BYTES) {
      setError('Image must be 3 MB or smaller.');
      return;
    }
    setError('');
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
    setZoom(1);
    setOffsetX(0);
    setOffsetY(0);
  };

  const handleUpload = async () => {
    if (!previewUrl) return;
    try {
      const blob = await cropImageTo4By5Blob(previewUrl, zoom, offsetX, offsetY);
      const formData = new FormData();
      formData.append('photo', blob, 'profile.webp');
      onUpload?.(formData);
    } catch {
      setError('Unable to process image. Please choose another file.');
    }
  };

  return (
    <ProfileModalShell
      open={open}
      title="Update profile photo"
      isDirty={Boolean(previewUrl)}
      onClose={onClose}
    >
      <div className="space-y-4">
        <input
          ref={inputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          aria-label="Choose profile photo"
          onChange={handleFileChange}
          className="block w-full text-sm text-[#5C6271] file:mr-3 file:rounded-lg file:border file:border-[#E3E8F0] file:bg-[#EFF2F9] file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-[#283987]"
        />
        <p className="text-xs text-[#5C6271]">JPG, PNG, or WebP up to 3 MB. Cropped to 4:5.</p>
        {error && <p className="text-xs text-red-600">{error}</p>}

        {previewUrl && (
          <div className="space-y-3">
            <div className="mx-auto h-[210px] w-[168px] overflow-hidden rounded-2xl border border-[#E3E8F0] bg-[#EFF2F9]">
              <img
                src={previewUrl}
                alt="Crop preview"
                className="h-full w-full object-cover"
                style={{
                  transform: `scale(${zoom}) translate(${offsetX / 4}%, ${offsetY / 4}%)`,
                }}
              />
            </div>

            <div className="space-y-2 text-xs text-[#5C6271]">
              <label className="block">
                <span>Zoom ({zoom.toFixed(1)}x)</span>
                <input
                  type="range"
                  min={1}
                  max={2.5}
                  step={0.1}
                  value={zoom}
                  onChange={(e) => setZoom(Number(e.target.value))}
                  className="mt-1 w-full accent-[#283987]"
                />
              </label>
              <label className="block">
                <span>Horizontal position</span>
                <input
                  type="range"
                  min={-100}
                  max={100}
                  value={offsetX}
                  onChange={(e) => setOffsetX(Number(e.target.value))}
                  className="mt-1 w-full accent-[#283987]"
                />
              </label>
              <label className="block">
                <span>Vertical position</span>
                <input
                  type="range"
                  min={-100}
                  max={100}
                  value={offsetY}
                  onChange={(e) => setOffsetY(Number(e.target.value))}
                  className="mt-1 w-full accent-[#283987]"
                />
              </label>
            </div>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
          {hasPhoto ? (
            <Button
              type="button"
              variant="secondary"
              disabled={isUploading}
              onClick={() => onRemove?.()}
              className="border border-red-300 bg-white text-red-700 hover:bg-red-50"
            >
              <Trash2 className="mr-1.5 h-4 w-4" aria-hidden="true" />
              Remove photo
            </Button>
          ) : (
            <span />
          )}
          <div className="flex gap-2">
            <Button type="button" variant="secondary" onClick={onClose}>
              Cancel
            </Button>
            <Button
              type="button"
              variant="primary"
              disabled={!previewUrl || isUploading}
              onClick={handleUpload}
            >
              <Upload className="mr-1.5 h-4 w-4" aria-hidden="true" />
              {isUploading ? 'Uploading...' : 'Save photo'}
            </Button>
          </div>
        </div>
      </div>
    </ProfileModalShell>
  );
}
