# Dockerfile for Railway Deployment
FROM python:3.13-slim

# Install system dependencies (libgomp1 is required by LightGBM for OpenMP)
RUN apt-get update && apt-get install -y \
    libgomp1 \
    curl \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

# Copy requirements and install python packages
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Pre-download NLTK vader_lexicon at build time to avoid runtime cold-start download
ENV NLTK_DATA=/usr/local/share/nltk_data
RUN python -m nltk.downloader -d /usr/local/share/nltk_data vader_lexicon

# Create non-root user
RUN useradd --create-home --shell /bin/bash appuser

# Copy all application code and ensure appuser owns /app and writable cache dir
COPY --chown=appuser:appuser . .
RUN mkdir -p /app/cache && chown -R appuser:appuser /app

USER appuser

# Expose default port
EXPOSE 8000

# Start the FastAPI application on the port provided by Railway (reads $PORT in Python)
CMD ["python", "main.py"]
