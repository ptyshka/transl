/** Transcription list and viewer */
import { useState, useEffect, useCallback } from 'react';
import { api } from '../api/client';
import type { Transcription, TranscriptionText } from '../types';
import { FileText, Trash2, Copy, Download, RefreshCw, Clock, CheckCircle, AlertCircle, Loader2, ChevronLeft, ChevronRight } from 'lucide-react';

export default function TranscriptionList() {
  const [transcriptions, setTranscriptions] = useState<Transcription[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [selectedText, setSelectedText] = useState<TranscriptionText | null>(null);
  const [loadingText, setLoadingText] = useState(false);
  const [copied, setCopied] = useState(false);

  const perPage = 15;

  const fetchTranscriptions = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api.getTranscriptions(page, perPage);
      setTranscriptions(data.transcriptions);
      setTotal(data.total);
    } catch (err) {
      console.error('Failed to fetch transcriptions:', err);
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => {
    fetchTranscriptions();
  }, [fetchTranscriptions]);

  // Auto-refresh for pending/processing items
  useEffect(() => {
    const hasActive = transcriptions.some(t => t.status === 'pending' || t.status === 'processing');
    if (!hasActive) return;

    const interval = setInterval(fetchTranscriptions, 5000);
    return () => clearInterval(interval);
  }, [transcriptions, fetchTranscriptions]);

  const handleSelect = async (id: string) => {
    if (selectedId === id) {
      setSelectedId(null);
      setSelectedText(null);
      return;
    }

    setSelectedId(id);
    setLoadingText(true);
    try {
      const text = await api.getTranscriptionText(id);
      setSelectedText(text);
    } catch (err) {
      setSelectedText(null);
    } finally {
      setLoadingText(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Удалить эту транскрипцию?')) return;
    try {
      await api.deleteTranscription(id);
      if (selectedId === id) {
        setSelectedId(null);
        setSelectedText(null);
      }
      fetchTranscriptions();
    } catch (err) {
      console.error('Failed to delete:', err);
    }
  };

  const handleCopy = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownload = (text: string, filename: string) => {
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename.replace(/\.[^.]+$/, '') + '.txt';
    a.click();
    URL.revokeObjectURL(url);
  };

  const formatDuration = (seconds: number | null) => {
    if (!seconds) return '—';
    const m = Math.floor(seconds / 60);
    const s = Math.floor(seconds % 60);
    return `${m}:${String(s).padStart(2, '0')}`;
  };

  const formatSize = (bytes: number) => {
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  const totalPages = Math.ceil(total / perPage);

  const getStatusBadge = (status: string) => {
    const map: Record<string, { label: string; color: string; icon: any }> = {
      pending: { label: 'Ожидание', color: 'bg-slate-500/10 text-slate-400', icon: Clock },
      processing: { label: 'Обработка', color: 'bg-amber-500/10 text-amber-400', icon: Loader2 },
      completed: { label: 'Готово', color: 'bg-emerald-500/10 text-emerald-400', icon: CheckCircle },
      failed: { label: 'Ошибка', color: 'bg-red-500/10 text-red-400', icon: AlertCircle },
    };
    const { label, color, icon: Icon } = map[status] || map.pending;
    return (
      <span className={`inline-flex items-center gap-1.5 text-xs px-2 py-1 rounded-full ${color}`}>
        <Icon className={`w-3 h-3 ${status === 'processing' ? 'animate-spin' : ''}`} />
        {label}
      </span>
    );
  };

  return (
    <div className="animate-fade-in">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-white">Транскрипции</h1>
          <p className="text-slate-400 mt-1">{total} {total === 1 ? 'файл' : 'файлов'}</p>
        </div>
        <button
          onClick={fetchTranscriptions}
          className="p-2 rounded-lg bg-[#1e293b] border border-[#334155] text-slate-400 hover:text-white hover:border-emerald-500/50 transition-colors"
        >
          <RefreshCw className="w-4 h-4" />
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* List */}
        <div className="bg-[#1e293b] border border-[#334155] rounded-xl overflow-hidden">
          {loading ? (
            <div className="flex items-center justify-center h-64">
              <div className="w-6 h-6 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin" />
            </div>
          ) : transcriptions.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-64 text-slate-400">
              <FileText className="w-12 h-12 mb-3 opacity-30" />
              <p className="text-sm">Нет транскрипций</p>
            </div>
          ) : (
            <>
              <div className="divide-y divide-[#334155] max-h-[calc(100vh-280px)] overflow-y-auto">
                {transcriptions.map((t) => (
                  <div
                    key={t.id}
                    onClick={() => handleSelect(t.id)}
                    className={`p-4 cursor-pointer transition-colors ${
                      selectedId === t.id
                        ? 'bg-emerald-500/5 border-l-2 border-l-emerald-500'
                        : 'hover:bg-[#0f172a]/50 border-l-2 border-l-transparent'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium text-white truncate">{t.original_filename}</p>
                        <div className="flex items-center gap-3 mt-1.5 text-xs text-slate-400">
                          <span>{formatSize(t.file_size)}</span>
                          <span>{formatDuration(t.duration)}</span>
                          {t.language && <span className="uppercase">{t.language}</span>}
                        </div>
                        <p className="text-xs text-slate-500 mt-1">
                          {new Date(t.created_at).toLocaleString('ru-RU')}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 flex-shrink-0">
                        {getStatusBadge(t.status)}
                        <button
                          onClick={(e) => { e.stopPropagation(); handleDelete(t.id); }}
                          className="p-1.5 rounded text-slate-400 hover:text-red-400 hover:bg-red-500/5 transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="flex items-center justify-between p-3 border-t border-[#334155]">
                  <button
                    onClick={() => setPage(p => Math.max(1, p - 1))}
                    disabled={page === 1}
                    className="p-1.5 rounded text-slate-400 hover:text-white disabled:opacity-30 transition-colors"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <span className="text-xs text-slate-400">
                    {page} из {totalPages}
                  </span>
                  <button
                    onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                    disabled={page === totalPages}
                    className="p-1.5 rounded text-slate-400 hover:text-white disabled:opacity-30 transition-colors"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              )}
            </>
          )}
        </div>

        {/* Text viewer */}
        <div className="bg-[#1e293b] border border-[#334155] rounded-xl overflow-hidden">
          {!selectedId ? (
            <div className="flex flex-col items-center justify-center h-64 text-slate-400">
              <FileText className="w-12 h-12 mb-3 opacity-30" />
              <p className="text-sm">Выберите транскрипцию для просмотра</p>
            </div>
          ) : loadingText ? (
            <div className="flex items-center justify-center h-64">
              <div className="w-6 h-6 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin" />
            </div>
          ) : selectedText ? (
            <div className="flex flex-col h-full max-h-[calc(100vh-280px)]">
              {/* Header */}
              <div className="flex items-center justify-between p-4 border-b border-[#334155]">
                <div>
                  <p className="text-sm font-medium text-white">
                    {transcriptions.find(t => t.id === selectedId)?.original_filename}
                  </p>
                  <p className="text-xs text-slate-400 mt-0.5">
                    {selectedText.language?.toUpperCase()} • {formatDuration(selectedText.duration)}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleCopy(selectedText.text)}
                    className="p-2 rounded-lg text-slate-400 hover:text-emerald-400 hover:bg-emerald-500/5 transition-colors"
                    title="Копировать"
                  >
                    <Copy className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => handleDownload(selectedText.text, transcriptions.find(t => t.id === selectedId)?.original_filename || 'transcription')}
                    className="p-2 rounded-lg text-slate-400 hover:text-emerald-400 hover:bg-emerald-500/5 transition-colors"
                    title="Скачать"
                  >
                    <Download className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {copied && (
                <div className="mx-4 mt-2 p-2 bg-emerald-500/10 border border-emerald-500/20 rounded-lg text-emerald-400 text-xs text-center">
                  Скопировано в буфер обмена
                </div>
              )}

              {/* Text content */}
              <div className="flex-1 overflow-y-auto p-4">
                {selectedText.segments.length > 0 ? (
                  <div className="space-y-2">
                    {selectedText.segments.map((seg) => (
                      <div key={seg.id} className="flex gap-3 group">
                        <span className="text-xs text-slate-500 font-mono w-16 flex-shrink-0 pt-0.5">
                          {formatDuration(seg.start)}
                        </span>
                        <p className="text-sm text-slate-200 leading-relaxed">{seg.text}</p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-slate-200 leading-relaxed whitespace-pre-wrap">
                    {selectedText.text}
                  </p>
                )}
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center h-64 text-slate-400">
              <AlertCircle className="w-12 h-12 mb-3 opacity-30" />
              <p className="text-sm">Транскрипция ещё не завершена</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
