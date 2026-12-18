import io
import os
import numpy as np
import pandas as pd
import pytest
from pypdf import PdfReader
from unittest.mock import patch
from fastapi.testclient import TestClient

from main import app
from app.services.risk_engine import risk_service
from app.services.pdf_generator import PDFReportGenerator

client = TestClient(app)


def _mock_market_df():
    dates = pd.date_range(end="2026-12-18", periods=400, freq="B")
    rng = np.random.default_rng(42)
    df = pd.DataFrame(index=dates)
    for ticker, base in [("AAPL", 200.0), ("MSFT", 400.0), ("BTC-USD", 90000.0), ("ETH-USD", 3200.0)]:
        rets = rng.normal(0.0004, 0.015, size=len(dates))
        df[ticker] = base * np.exp(np.cumsum(rets))
    return df, "live_market"


def _mock_news_df():
    return pd.DataFrame([
        {
            "ticker": "AAPL",
            "title": "Apple announces quarterly dividend growth",
            "pub_date": "2026-12-18 10:00",
            "compound": 0.45,
            "pos": 0.4,
            "neg": 0.0,
            "neu": 0.6,
        }
    ])


def test_health_check():
    response = client.get("/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "healthy"
    assert "version" in data


def test_get_tickers():
    response = client.get("/api/v1/market/tickers")
    assert response.status_code == 200
    data = response.json()
    assert "supported_tickers" in data
    assert "AAPL" in data["supported_tickers"]


def test_get_metadata():
    response = client.get("/api/v1/risk/metadata")
    assert response.status_code == 200
    data = response.json()
    assert "evt_cap_threshold" in data


def test_analyze_risk_endpoint_mocked():
    payload = {
        "ticker": "AAPL",
        "portfolio_value": 1000000.0,
        "confidence_level": 0.95,
    }
    with patch.object(risk_service, "fetch_market_data_with_source", return_value=_mock_market_df()), \
         patch.object(risk_service, "fetch_live_news_sentiment", return_value=_mock_news_df()):
        response = client.post("/api/v1/risk/analyze", json=payload)

    assert response.status_code == 200
    data = response.json()
    assert data["ticker"] == "AAPL"
    assert data["data_source"] == "live_market"
    assert "predicted_volatility_annualized" in data
    assert "daily_var_usd" in data
    assert "daily_es_usd" in data
    assert "kupiec_p_value" in data
    assert data["basel_zone"] in ["GREEN", "YELLOW", "RED"]
    assert len(data["compliance_matrix"]) == 3
    assert len(data["stress_scenarios"]) == 3
    assert data["feature_importance"] is not None
    assert len(data["feature_importance"]["features"]) == 9
    assert len(data["feature_importance"]["gains"]) == 9


def test_export_pdf_endpoint_mocked():
    payload = {
        "ticker": "AAPL",
        "portfolio_value": 1000000.0,
        "confidence_level": 0.95,
    }
    with patch.object(risk_service, "fetch_market_data_with_source", return_value=_mock_market_df()), \
         patch.object(risk_service, "fetch_live_news_sentiment", return_value=_mock_news_df()):
        response = client.post("/api/v1/risk/export-pdf", json=payload)

    assert response.status_code == 200
    assert response.headers["content-type"] == "application/pdf"
    assert len(response.content) > 1000


def test_invalid_ticker_path_traversal_rejected():
    for bad_ticker in ["../../tmp/test", "INVALID", "AAPL;rm -rf /"]:
        response = client.post(
            "/api/v1/risk/analyze",
            json={"ticker": bad_ticker, "portfolio_value": 100000.0, "confidence_level": 0.95},
        )
        assert response.status_code == 422


def test_cors_blocks_unlisted_origin_and_disables_credentials():
    response = client.options(
        "/api/v1/market/tickers",
        headers={"Origin": "https://evil.example.com", "Access-Control-Request-Method": "GET"},
    )
    assert response.headers.get("access-control-allow-origin") != "*"
    assert response.headers.get("access-control-allow-credentials") != "true"


def test_cors_allows_vercel_preview_origin():
    preview_origin = "https://autonomous-financial-risk-agent-pr-42.vercel.app"
    response = client.options(
        "/api/v1/market/tickers",
        headers={"Origin": preview_origin, "Access-Control-Request-Method": "GET"},
    )
    assert response.headers.get("access-control-allow-origin") == preview_origin
    assert response.headers.get("access-control-allow-credentials") != "true"

    unrelated_vercel = client.options(
        "/api/v1/market/tickers",
        headers={"Origin": "https://unrelated-app.vercel.app", "Access-Control-Request-Method": "GET"},
    )
    assert unrelated_vercel.headers.get("access-control-allow-origin") != "https://unrelated-app.vercel.app"


def test_pdf_generator_dynamic_red_zone_and_synthetic_warning():
    sample = {
        "ticker": "BTC-USD",
        "portfolio_value": 500000.0,
        "confidence_level": 0.99,
        "predicted_volatility_annualized": 0.65,
        "daily_var_pct": 4.2,
        "daily_var_usd": 21000.0,
        "daily_es_pct": 6.1,
        "daily_es_usd": 30500.0,
        "evt_cap_threshold": 0.6926,
        "total_observations": 200,
        "var_violations": 12,
        "observed_violation_rate": 6.0,
        "kupiec_pof_stat": 14.5,
        "kupiec_p_value": 0.0001,
        "basel_zone": "RED",
        "data_source": "synthetic_fallback",
    }
    pdf_bytes = PDFReportGenerator.generate_risk_report(sample)
    assert pdf_bytes.startswith(b"%PDF")
    assert len(pdf_bytes) > 1000

    reader = PdfReader(io.BytesIO(pdf_bytes))
    extracted_text = "\n".join(page.extract_text() or "" for page in reader.pages)
    assert "RED ZONE" in extracted_text
    assert "synthetic fallback" in extracted_text
    assert "GAGAL" in extracted_text
    assert "Ekspektasi 1.00%" in extracted_text


def test_synthetic_fallback_prices_strictly_positive():
    with patch("app.services.risk_engine.yf.download", side_effect=RuntimeError("offline")), \
         patch("app.services.risk_engine.os.path.exists", return_value=False):
        risk_service._market_cache.clear()
        df, source = risk_service.fetch_market_data_with_source(["AAPL"], period="1y")
    assert source == "synthetic_fallback"
    assert (df["AAPL"] > 0).all()
    assert np.isfinite(np.log(df["AAPL"] / df["AAPL"].shift(1)).dropna()).all()


def test_crypto_vs_equity_annualization():
    assert risk_service._get_trading_days("BTC-USD") == 365
    assert risk_service._get_trading_days("ETH-USD") == 365
    assert risk_service._get_trading_days("AAPL") == 252
    assert risk_service._get_trading_days("MSFT") == 252


def test_asset_class_evt_cap_and_stress_loss_bounded():
    with patch.object(risk_service, "fetch_market_data_with_source", return_value=_mock_market_df()), \
         patch.object(risk_service, "fetch_live_news_sentiment", return_value=_mock_news_df()):
        aapl_res = client.post("/api/v1/risk/analyze", json={"ticker": "AAPL", "portfolio_value": 100000.0, "confidence_level": 0.95})
        btc_res = client.post("/api/v1/risk/analyze", json={"ticker": "BTC-USD", "portfolio_value": 100000.0, "confidence_level": 0.95})

    assert aapl_res.status_code == 200
    assert btc_res.status_code == 200
    aapl_data = aapl_res.json()
    btc_data = btc_res.json()

    assert aapl_data["evt_cap_threshold"] < 1.0
    assert btc_data["evt_cap_threshold"] > 1.0
    for sc in aapl_data["stress_scenarios"] + btc_data["stress_scenarios"]:
        assert sc["stressed_loss_usd"] <= 100000.0
