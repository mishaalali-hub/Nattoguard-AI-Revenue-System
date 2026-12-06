
FROM python:3.13-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PYTHONPATH=/app/src

WORKDIR /app

# Install OpenMP support for XGBoost
RUN apt-get update && \
    apt-get install -y --no-install-recommends libgomp1 && \
    rm -rf /var/lib/apt/lists/*

# Install backend dependencies
COPY requirements-backend.txt ./

RUN python -m pip install --no-cache-dir \
    -r requirements-backend.txt && \
    python -m pip check

# Copy backend services and trained models
COPY src/ ./src/
COPY models/v2/ ./models/v2/

# Run as a non-root user
RUN useradd --create-home --uid 10001 appuser

USER appuser

EXPOSE 8000

HEALTHCHECK --interval=30s --timeout=5s \
    --start-period=30s --retries=3 \
    CMD python -c "import urllib.request; urllib.request.urlopen('http://127.0.0.1:8000/health', timeout=3)"

CMD ["python", "-m", "uvicorn", "nattoguard.api:app", "--host", "0.0.0.0", "--port", "8000"]
