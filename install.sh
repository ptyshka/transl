#!/bin/bash
# ============================================================
# Whisper Transcribe — Installation Script
# ============================================================
# This script sets up the application with Docker Compose.
# Requirements: Docker, Docker Compose, NVIDIA drivers
# ============================================================

set -e

GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m'

echo -e "${GREEN}╔══════════════════════════════════════════════╗${NC}"
echo -e "${GREEN}║   Whisper Transcribe — Installation          ║${NC}"
echo -e "${GREEN}║   Локальная транскрибация аудио              ║${NC}"
echo -e "${GREEN}╚══════════════════════════════════════════════╝${NC}"
echo ""

# Check Docker
if ! command -v docker &> /dev/null; then
    echo -e "${RED}❌ Docker не установлен.${NC}"
    echo "Установите Docker: https://docs.docker.com/engine/install/ubuntu/"
    exit 1
fi

# Check Docker Compose
if ! command -v docker compose &> /dev/null; then
    echo -e "${RED}❌ Docker Compose не установлен.${NC}"
    echo "Установите Docker Compose: https://docs.docker.com/compose/install/"
    exit 1
fi

# Check NVIDIA drivers
if ! command -v nvidia-smi &> /dev/null; then
    echo -e "${YELLOW}⚠️  NVIDIA drivers не обнаружены.${NC}"
    echo -e "${YELLOW}   Приложение будет работать на CPU (медленнее).${NC}"
    echo ""
    read -p "Продолжить с CPU? (y/n): " -n 1 -r
    echo
    if [[ ! $REPLY =~ ^[Yy]$ ]]; then
        exit 1
    fi
    # Set CPU mode
    export DEVICE=cpu
    export COMPUTE_TYPE=int8
else
    echo -e "${GREEN}✓ NVIDIA GPU обнаружен:${NC}"
    nvidia-smi --query-gpu=name,memory.total --format=csv,noheader
    echo ""
fi

# Check NVIDIA Container Toolkit
if ! docker info 2>/dev/null | grep -q "nvidia"; then
    echo -e "${YELLOW}⚠️  NVIDIA Container Toolkit не обнаружен.${NC}"
    echo "Для GPU-ускорения установите:"
    echo "  sudo apt-get install -y nvidia-container-toolkit"
    echo "  sudo nvidia-ctk runtime configure --runtime=docker"
    echo "  sudo systemctl restart docker"
    echo ""
    echo -e "${YELLOW}   Продолжаем без GPU-поддержки...${NC}"
fi

# Create .env if not exists
if [ ! -f .env ]; then
    echo -e "${GREEN}📝 Создаю конфигурацию...${NC}"
    
    # Generate random secret key
    SECRET=$(openssl rand -hex 32 2>/dev/null || echo "change-this-$(date +%s)")
    
    cat > .env << EOF
# Whisper Transcribe Configuration
SECRET_KEY=${SECRET}
WHISPER_MODEL=medium
DEVICE=${DEVICE:-cuda}
COMPUTE_TYPE=${COMPUTE_TYPE:-float16}
EOF
    
    echo -e "${GREEN}✓ Конфигурация создана (.env)${NC}"
else
    echo -e "${GREEN}✓ Конфигурация уже существует (.env)${NC}"
fi

# Create upload directory
mkdir -p backend/uploads backend/data

# Build and start
echo ""
echo -e "${GREEN}🚀 Запуск приложения...${NC}"
echo "  Это может занять несколько минут при первом запуске"
echo "  (загрузка моделей и сборка контейнеров)"
echo ""

docker compose up -d --build

echo ""
echo -e "${GREEN}╔══════════════════════════════════════════════╗${NC}"
echo -e "${GREEN}║   ✓ Приложение запущено!                     ║${NC}"
echo -e "${GREEN}╠══════════════════════════════════════════════╣${NC}"
echo -e "${GREEN}║                                              ║${NC}"
echo -e "${GREEN}║   Адрес:  http://localhost:3000              ║${NC}"
echo -e "${GREEN}║                                              ║${NC}"
echo -e "${GREEN}║   Логин:  admin                              ║${NC}"
echo -e "${GREEN}║   Пароль: admin123                           ║${NC}"
echo -e "${GREEN}║                                              ║${NC}"
echo -e "${GREEN}║   ⚠️  Смените пароль после первого входа!    ║${NC}"
echo -e "${GREEN}║                                              ║${NC}"
echo -e "${GREEN}╚══════════════════════════════════════════════╝${NC}"
echo ""
echo -e "${YELLOW}Полезные команды:${NC}"
echo "  docker compose logs -f    # Просмотр логов"
echo "  docker compose down       # Остановка"
echo "  docker compose restart    # Перезапуск"
