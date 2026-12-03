# Whisper Transcribe — Локальная транскрибация аудио

Клиент-серверное приложение для локальной транскрибации аудиофайлов с использованием модели Whisper (faster-whisper). Все данные обрабатываются локально, без передачи во внешние сервисы.

## Возможности

- 🎙️ **Локальная транскрибация** — Whisper (faster-whisper) с GPU-ускорением
- 👥 **Многопользовательский режим** — персональные учётные записи для журналистов
- 🔒 **Приватность** — данные не покидают локальный сервер
- 🎨 **Современный интерфейс** — минималистичный дизайн в зелёных тонах
- 📝 **Таймкоды** — транскрипция с разбивкой на сегменты и временными метками
- 🌍 **Автоопределение языка** — распознавание языка речи
- 📋 **Копирование и экспорт** — текст можно скопировать или скачать

## Системные требования

- **ОС:** Linux (Ubuntu 20.04+)
- **GPU:** NVIDIA (рекомендуется RTX 3060 или лучше)
- **RAM:** 16 GB+
- **Диск:** 10 GB свободного места (для моделей)
- **Docker:** 20.10+ с NVIDIA Container Toolkit

## Быстрый старт

### 1. Установите NVIDIA Container Toolkit

```bash
# Добавьте репозиторий NVIDIA
distribution=$(. /etc/os-release;echo $ID$VERSION_ID)
curl -fsSL https://nvidia.github.io/libnvidia-container/gpgkey | sudo gpg --dearmor -o /usr/share/keyrings/nvidia-container-toolkit-keyring.gpg
curl -s -L https://nvidia.github.io/libnvidia-container/$distribution/libnvidia-container.list | \
  sed 's#deb https://#deb [signed-by=/usr/share/keyrings/nvidia-container-toolkit-keyring.gpg] https://#g' | \
  sudo tee /etc/apt/sources.list.d/nvidia-container-toolkit.list

# Установите
sudo apt-get update
sudo apt-get install -y nvidia-container-toolkit
sudo nvidia-ctk runtime configure --runtime=docker
sudo systemctl restart docker
```

### 2. Запустите приложение

```bash
# Клонируйте/скопируйте проект
cd whisper-transcribe

# Скопируйте и настройте конфигурацию
cp .env.example .env
# Отредактируйте .env при необходимости

# Запустите одной командой
docker compose up -d
```

### 3. Откройте в браузере

Перейдите на `http://localhost:3000`

**Учётная запись администратора (создаётся автоматически):**
- Логин: `admin`
- Пароль: `admin123`

> ⚠️ **Важно:** Смените пароль администратора после первого входа!

## Конфигурация

Файл `.env`:

| Параметр | Описание | По умолчанию |
|----------|----------|--------------|
| `SECRET_KEY` | Ключ для подписи JWT-токенов | `change-this...` |
| `WHISPER_MODEL` | Размер модели (tiny, base, small, medium, large-v3) | `medium` |
| `DEVICE` | Устройство для инференса (cuda, cpu) | `cuda` |
| `COMPUTE_TYPE` | Точность вычислений (float16, int8) | `float16` |

### Выбор модели

| Модель | VRAM | Скорость | Качество |
|--------|------|----------|----------|
| tiny | ~1 GB | Очень быстро | Базовое |
| base | ~1 GB | Быстро | Хорошее |
| small | ~2 GB | Средне | Очень хорошее |
| medium | ~5 GB | Медленнее | Отличное |
| large-v3 | ~10 GB | Медленно | Лучшее |

Для RTX 3060 (12 GB VRAM) рекомендуется модель `medium` или `large-v3`.

## Структура проекта

```
whisper-transcribe/
├── docker-compose.yml      # Оркестрация контейнеров
├── Dockerfile              # Frontend (React + Nginx)
├── nginx.conf              # Конфигурация Nginx
├── .env.example            # Пример конфигурации
├── backend/
│   ├── Dockerfile          # Backend (Python + CUDA)
│   ├── requirements.txt    # Python зависимости
│   └── app/
│       ├── main.py         # FastAPI приложение
│       ├── config.py       # Конфигурация
│       ├── database.py     # SQLAlchemy + SQLite
│       ├── models.py       # Модели БД
│       ├── schemas.py      # Pydantic схемы
│       ├── auth.py         # JWT аутентификация
│       ├── routes/         # API маршруты
│       └── services/       # Whisper сервис
├── src/                    # Frontend (React + TypeScript)
│   ├── App.tsx
│   ├── api/client.ts       # API клиент
│   ├── context/            # Auth контекст
│   └── components/         # UI компоненты
└── public/
    └── favicon.svg
```

## API

### Аутентификация
- `POST /api/auth/register` — Регистрация
- `POST /api/auth/login` — Вход (получение токена)
- `GET /api/auth/me` — Информация о текущем пользователе

### Транскрипции
- `POST /api/transcriptions/upload` — Загрузка аудиофайла
- `GET /api/transcriptions/` — Список транскрипций
- `GET /api/transcriptions/{id}` — Детали транскрипции
- `GET /api/transcriptions/{id}/text` — Текст транскрипции с сегментами
- `DELETE /api/transcriptions/{id}` — Удаление

### Администрирование
- `GET /api/users/` — Список пользователей
- `POST /api/users/` — Создание пользователя
- `DELETE /api/users/{id}` — Удаление пользователя

## Поддерживаемые форматы

MP3, WAV, M4A, FLAC, OGG, WMA, AAC, WebM, MP4

Максимальный размер файла: 500 MB

## Управление

```bash
# Просмотр логов
docker compose logs -f

# Остановка
docker compose down

# Перезапуск
docker compose restart

# Обновление
docker compose pull && docker compose up -d --build
```

## Безопасность

- JWT-токены с ограниченным сроком действия (8 часов)
- Хеширование паролей (bcrypt)
- CORS ограничен локальными адресами
- HTTP security headers через Nginx
- Валидация всех входных данных
- Изоляция пользователей (каждый видит только свои файлы)

## Устранение неполадок

**Модель не загружается / нет GPU:**
```bash
# Проверьте доступность GPU
docker compose exec backend nvidia-smi
```

**Ошибка CUDA out of memory:**
- Уменьшите модель в `.env` (например, `WHISPER_MODEL=small`)
- Или измените `COMPUTE_TYPE=int8`

**Приложение недоступно:**
```bash
# Проверьте статус контейнеров
docker compose ps

# Проверьте логи
docker compose logs backend
docker compose logs frontend
```

## Лицензия

MIT
