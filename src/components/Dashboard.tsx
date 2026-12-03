/** Dashboard overview */
import { useState, useEffect } from 'react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import type { ServiceStatus, TranscriptionListResponse } from '../types';
import { FileText, Clock, CheckCircle, AlertCircle, Cpu, HardDrive } from 'lucide-react';

export default function Dashboard() {
  const { user } = useAuth();
  const [status, setStatus] = useState<ServiceStatus | null>(null);
  const [transcriptions, setTranscriptions] = useState<TranscriptionListResponse | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [statusData, transData] = await Promise.all([
          api.getStatus(),
          api.getTranscriptions(1, 5),
        ]);
        setStatus(statusData);
        setTranscriptions(transData);
      } catch (err) {
        console.error('Failed to fetch dashboard data:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const completedCount = transcriptions?.transcriptions.filter(t => t.status === 'completed').length || 0;
  const pendingCount = transcriptions?.transcriptions.filter(t => t.status === 'processing' || t.status === 'pending').length || 0;

  return (
    <div className="animate-fade-in">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-white">
          Добро пожаловать, {user?.full_name || user?.username}
        </h1>
        <p className="text-slate-400 mt-1">Обзор системы транскрибации</p>
      </div>

      {/* Stats cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
        <div className="bg-[#1e293b] border border-[#334155] rounded-xl p-5">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 rounded-lg bg-emerald-500/10 flex items-center justify-center">
              <FileText className="w-5 h-5 text-emerald-400" />
            </div>
            <span className="text-sm text-slate-400">Всего транскрипций</span>
          </div>
          <p className="text-3xl font-bold text-white">{transcriptions?.total || 0}</p>
        </div>

        <div className="bg-[#1e293b] border border-[#334155] rounded-xl p-5">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 rounded-lg bg-blue-500/10 flex items-center justify-center">
              <CheckCircle className="w-5 h-5 text-blue-400" />
            </div>
            <span className="text-sm text-slate-400">Завершённые</span>
          </div>
          <p className="text-3xl font-bold text-white">{completedCount}</p>
        </div>

        <div className="bg-[#1e293b] border border-[#334155] rounded-xl p-5">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 rounded-lg bg-amber-500/10 flex items-center justify-center">
              <Clock className="w-5 h-5 text-amber-400" />
            </div>
            <span className="text-sm text-slate-400">В обработке</span>
          </div>
          <p className="text-3xl font-bold text-white">{pendingCount}</p>
        </div>
      </div>

      {/* System info */}
      {status && (
        <div className="bg-[#1e293b] border border-[#334155] rounded-xl p-6 mb-8">
          <h2 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
            <Cpu className="w-5 h-5 text-emerald-400" />
            Система
          </h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div>
              <p className="text-xs text-slate-400 mb-1">Модель</p>
              <p className="text-sm font-medium text-white">{status.model}</p>
            </div>
            <div>
              <p className="text-xs text-slate-400 mb-1">Устройство</p>
              <p className="text-sm font-medium text-white flex items-center gap-1.5">
                <span className={`w-2 h-2 rounded-full ${status.device === 'cuda' ? 'bg-emerald-400' : 'bg-amber-400'}`} />
                {status.device === 'cuda' ? 'GPU (CUDA)' : 'CPU'}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-400 mb-1">Точность</p>
              <p className="text-sm font-medium text-white">{status.compute_type}</p>
            </div>
            <div>
              <p className="text-xs text-slate-400 mb-1">Макс. размер файла</p>
              <p className="text-sm font-medium text-white">{status.max_file_size_mb} MB</p>
            </div>
          </div>
        </div>
      )}

      {/* Recent transcriptions */}
      <div className="bg-[#1e293b] border border-[#334155] rounded-xl p-6">
        <h2 className="text-lg font-semibold text-white mb-4">Последние транскрипции</h2>
        {transcriptions?.transcriptions.length === 0 ? (
          <p className="text-slate-400 text-sm">Нет транскрипций. Загрузите аудиофайл для начала работы.</p>
        ) : (
          <div className="space-y-3">
            {transcriptions?.transcriptions.slice(0, 5).map((t) => (
              <div key={t.id} className="flex items-center justify-between p-3 bg-[#0f172a] rounded-lg border border-[#334155]">
                <div className="flex items-center gap-3 min-w-0">
                  <div className={`w-2 h-2 rounded-full flex-shrink-0 ${
                    t.status === 'completed' ? 'bg-emerald-400' :
                    t.status === 'processing' ? 'bg-amber-400 animate-pulse' :
                    t.status === 'failed' ? 'bg-red-400' :
                    'bg-slate-400'
                  }`} />
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-white truncate">{t.original_filename}</p>
                    <p className="text-xs text-slate-400">
                      {new Date(t.created_at).toLocaleString('ru-RU')}
                      {t.duration && ` • ${Math.floor(t.duration / 60)}:${String(Math.floor(t.duration % 60)).padStart(2, '0')}`}
                    </p>
                  </div>
                </div>
                <span className={`text-xs px-2 py-1 rounded-full flex-shrink-0 ${
                  t.status === 'completed' ? 'bg-emerald-500/10 text-emerald-400' :
                  t.status === 'processing' ? 'bg-amber-500/10 text-amber-400' :
                  t.status === 'failed' ? 'bg-red-500/10 text-red-400' :
                  'bg-slate-500/10 text-slate-400'
                }`}>
                  {t.status === 'completed' ? 'Готово' :
                   t.status === 'processing' ? 'Обработка' :
                   t.status === 'failed' ? 'Ошибка' : 'Ожидание'}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
