/** File upload component */
import { useState, useCallback } from 'react';
import { api } from '../api/client';
import { Upload as UploadIcon, FileAudio, X, CheckCircle, AlertCircle } from 'lucide-react';

interface UploadProps {
  onUploadComplete: () => void;
}

export default function Upload({ onUploadComplete }: UploadProps) {
  const [files, setFiles] = useState<File[]>([]);
  const [uploading, setUploading] = useState(false);
  const [results, setResults] = useState<{ name: string; success: boolean; error?: string }[]>([]);
  const [dragActive, setDragActive] = useState(false);

  const handleDrag = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    
    const droppedFiles = Array.from(e.dataTransfer.files);
    const audioFiles = droppedFiles.filter(f => {
      const ext = f.name.split('.').pop()?.toLowerCase();
      return ['mp3', 'wav', 'm4a', 'flac', 'ogg', 'wma', 'aac', 'webm', 'mp4'].includes(ext || '');
    });
    setFiles(prev => [...prev, ...audioFiles]);
  }, []);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      setFiles(prev => [...prev, ...Array.from(e.target.files!)]);
    }
  };

  const removeFile = (index: number) => {
    setFiles(prev => prev.filter((_, i) => i !== index));
  };

  const handleUpload = async () => {
    if (files.length === 0) return;
    
    setUploading(true);
    setResults([]);

    for (const file of files) {
      try {
        await api.uploadFile(file);
        setResults(prev => [...prev, { name: file.name, success: true }]);
      } catch (err: any) {
        setResults(prev => [...prev, { name: file.name, success: false, error: err.message }]);
      }
    }

    setUploading(false);
    setFiles([]);
    onUploadComplete();
  };

  const formatSize = (bytes: number) => {
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  return (
    <div className="animate-fade-in">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-white">Загрузка аудио</h1>
        <p className="text-slate-400 mt-1">Загрузите аудиофайл для транскрибации</p>
      </div>

      {/* Drop zone */}
      <div
        onDragEnter={handleDrag}
        onDragLeave={handleDrag}
        onDragOver={handleDrag}
        onDrop={handleDrop}
        className={`border-2 border-dashed rounded-2xl p-12 text-center transition-all ${
          dragActive
            ? 'border-emerald-500 bg-emerald-500/5'
            : 'border-[#334155] hover:border-slate-500'
        }`}
      >
        <div className="flex flex-col items-center">
          <div className={`w-16 h-16 rounded-2xl flex items-center justify-center mb-4 ${
            dragActive ? 'bg-emerald-500/10' : 'bg-[#1e293b]'
          }`}>
            <UploadIcon className={`w-8 h-8 ${dragActive ? 'text-emerald-400' : 'text-slate-400'}`} />
          </div>
          <p className="text-white font-medium mb-2">
            Перетащите аудиофайлы сюда
          </p>
          <p className="text-slate-400 text-sm mb-4">
            или нажмите для выбора
          </p>
          <label className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-medium rounded-lg cursor-pointer transition-colors">
            Выбрать файлы
            <input
              type="file"
              multiple
              accept=".mp3,.wav,.m4a,.flac,.ogg,.wma,.aac,.webm,.mp4"
              onChange={handleFileSelect}
              className="hidden"
            />
          </label>
          <p className="text-xs text-slate-500 mt-4">
            MP3, WAV, M4A, FLAC, OGG, AAC, WebM • Макс. 500 MB
          </p>
        </div>
      </div>

      {/* File list */}
      {files.length > 0 && (
        <div className="mt-6 bg-[#1e293b] border border-[#334155] rounded-xl p-4">
          <h3 className="text-sm font-medium text-white mb-3">
            Файлы для загрузки ({files.length})
          </h3>
          <div className="space-y-2 max-h-64 overflow-y-auto">
            {files.map((file, index) => (
              <div key={index} className="flex items-center justify-between p-3 bg-[#0f172a] rounded-lg">
                <div className="flex items-center gap-3 min-w-0">
                  <FileAudio className="w-4 h-4 text-emerald-400 flex-shrink-0" />
                  <div className="min-w-0">
                    <p className="text-sm text-white truncate">{file.name}</p>
                    <p className="text-xs text-slate-400">{formatSize(file.size)}</p>
                  </div>
                </div>
                <button
                  onClick={() => removeFile(index)}
                  className="text-slate-400 hover:text-red-400 transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>

          <button
            onClick={handleUpload}
            disabled={uploading}
            className="mt-4 w-full py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-medium rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
          >
            {uploading ? (
              <>
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                Загрузка...
              </>
            ) : (
              <>
                <UploadIcon className="w-4 h-4" />
                Загрузить и транскрибировать
              </>
            )}
          </button>
        </div>
      )}

      {/* Results */}
      {results.length > 0 && (
        <div className="mt-6 bg-[#1e293b] border border-[#334155] rounded-xl p-4">
          <h3 className="text-sm font-medium text-white mb-3">Результаты</h3>
          <div className="space-y-2">
            {results.map((result, index) => (
              <div key={index} className="flex items-center gap-3 p-3 bg-[#0f172a] rounded-lg">
                {result.success ? (
                  <CheckCircle className="w-4 h-4 text-emerald-400 flex-shrink-0" />
                ) : (
                  <AlertCircle className="w-4 h-4 text-red-400 flex-shrink-0" />
                )}
                <div className="min-w-0">
                  <p className="text-sm text-white truncate">{result.name}</p>
                  <p className={`text-xs ${result.success ? 'text-emerald-400' : 'text-red-400'}`}>
                    {result.success ? 'Файл загружен, обработка начата' : result.error}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
