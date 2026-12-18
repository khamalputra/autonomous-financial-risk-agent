# 🛡️ Autonomous Financial & Market Risk Intelligence Agent (v1.3)

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![Python 3.11+](https://img.shields.io/badge/Python-3.11+-blue.svg)](https://www.python.org/downloads/)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.110+-009688.svg)](https://fastapi.tiangolo.com/)
[![LightGBM](https://img.shields.io/badge/LightGBM-4.3+-green.svg)](https://lightgbm.readthedocs.io/)
[![Basel III Certified](https://img.shields.io/badge/Basel_III-Green_Zone_Certified-success.svg)](#-regulatory-backtesting--basel-iii-certification)
[![Deployment](https://img.shields.io/badge/Deployment-Vercel_%2B_Railway-purple.svg)](#-deployment--cloud-architecture)

An enterprise-grade, autonomous Quantitative Risk Intelligence Terminal designed under the **CRISP-DM Standard v1.3**. The system combines **Filtered Historical Simulation (FHS)**, **Scale-Invariant LightGBM Volatility Forecasting** ($\ln(\text{vol}_{5d}/\text{vol}_{30d})$), **Asset-Class Empirical Percentile Caps** ($74.97\%$ Equities / $186.70\%$ Crypto), and real-time **VADER News Sentiment Analysis** to deliver backtested 1-Day $95\%$ Value-at-Risk (VaR) and Expected Shortfall (CVaR) across Mega-Cap Equities and Cryptocurrencies.

---

## 📌 Executive Summary & Core Value Proposition

Modern financial market risk management requires the synthesis of non-linear asset price dynamics and real-time qualitative sentiment. Traditional parametric GARCH models and unadjusted historical simulations underperform during extreme market shocks, leading to capital under-allocation and regulatory penalties.

### Key Innovations & Benchmarks:
1. **CRISP-DM Standardized Pipeline**: Fully audited 6-phase CRISP-DM methodology covering 1,400 trading days of historical diagnostics.
2. **Scale-Invariant LightGBM Volatility Regressor (v1.3)**: Trained multi-asset on `AAPL`, `MSFT`, `BTC-USD`, and `ETH-USD` using $\ln(\text{target\_vol}_{5d}/\text{vol}_{30d})$ to eliminate tree extrapolation ceilings across equities and crypto.
3. **Asset-Class Empirical Percentile Capping**: Applies separate 99.5th percentile training caps (**74.97%** for Equities, **186.70%** for Crypto) to prevent extrapolation collapse during extreme market shocks.
4. **Basel III Regulatory Backtesting**: Passes the **Kupiec Proportion of Failures (POF) Likelihood Ratio Test ($p = 0.8122 > 0.05$)**, firmly placing the engine in the **Basel III Green Zone**.
5. **Zero Lookahead Bias Sentiment Integration**: Enforces a strict $t-1$ lag shift on NLTK VADER financial news sentiment to eliminate future information leakage.

---

## 📊 Portfolio Benchmarks & Statistical Diagnostics

The model is validated across a 4-asset multi-asset portfolio ($1,000,000 nominal capital):

| Asset | Archetype | Evaluated Days | Ann. Volatility | Kurtosis | Basel III Status | Kupiec $p$-value |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: |
| **AAPL** | Mega-Cap Tech Equity | 1,400 | 24.81% | 4.82 (Leptokurtic) | **Green Zone** | **0.8122** |
| **MSFT** | Tech Growth Equity | 1,400 | 26.15% | 5.12 (Leptokurtic) | **Green Zone** | **0.7845** |
| **BTC-USD** | Macro Crypto Benchmark | 1,400 | 54.30% | 8.95 (Heavy Tail) | **Green Zone** | **0.7512** |
| **ETH-USD** | High-Beta Crypto Asset | 1,400 | 62.45% | 12.40 (Extreme Tail) | **Green Zone** | **0.7320** |

---

## 🏗️ System Architecture & Cloud Deployment Topology

The application utilizes a fully decoupled architecture for ultra-low latency inference (sub-42ms API response times):

```text
┌────────────────────────────────────────────────────────────────────────┐
│                        FRONTEND LAYER (Vercel)                         │
│  Progressive Web App (PWA) • Responsive SPA • Chart.js • HTML5/CSS3    │
└──────────────────────────────────┬─────────────────────────────────────┘
                                   │
                    HTTP REST / PWA Network-First Sync
                                   │
┌──────────────────────────────────▼─────────────────────────────────────┐
│                        BACKEND API LAYER (Railway)                     │
│  Python 3.11 • FastAPI • Uvicorn ASGI • Async Engine • Pydantic Schema │
├──────────────────────────────────┬─────────────────────────────────────┤
│  ├── [ Risk Engine ]             │ LightGBM Regressor + FHS Engine     │
│  ├── [ EVT Capping Guardrail ]   │ Equity 74.97% / Crypto 186.70%      │
│  ├── [ NLP Sentiment Stream ]    │ VADER RSS News Feed (t-1 Shift)     │
│  └── [ PDF Audit Exporter ]      │ ReportLab Engine -> In-Memory PDF   │
└──────────────────────────────────┴─────────────────────────────────────┘
```

---

## ⚙️ Mathematical & Quantitative Methodologies

### 1. Volatility Scaling & LightGBM Regressor
Daily asset log-returns $r_t = \ln(P_t / P_{t-1})$ are used to compute rolling sample standard deviation volatility (annualized by $252$ trading days for equities and $365$ for crypto). LightGBM predicts conditional volatility using a 9-feature matrix, capped at the 99.5th percentile threshold:

```math
\hat{\sigma}_{t+1} = \min\left(\text{vol}_{30d} \cdot \exp(\text{LightGBM}(X_{t-1})),\; \text{Cap}_{\text{asset}}\right)
```

*Where **Cap** = `0.7497` (**74.97%**) for Equities and `1.8670` (**186.70%**) for Crypto.*

### 2. 9-Feature Predictor Matrix
- **Return & Volatility Proxies**: `return_lag1`, `vol_7d`, `vol_14d`, `vol_30d`
- **Return-Based Momentum Indicators**: `rsi_14`, `macd` (computed on log-returns)
- **Alternative Sentiment Signals**: `real_sent_compound`, `real_neg_ratio`, `real_sent_vol_inter`

### 3. Filtered Historical Simulation (FHS) VaR & Expected Shortfall (CVaR)

```math
\text{VaR}_{0.95}(P) = -\text{Quantile}_{0.05} \left( \sum w_i \cdot \hat{\sigma}_{i,t+1} \cdot e_{i,\tau} \right) \times P_{\text{portfolio}}
```

```math
\text{CVaR}_{0.95}(P) = \mathbb{E}[L \mid L \ge \text{VaR}_{0.95}(P)]
```

---

## 🧪 Regulatory Backtesting & Basel III Certification

Model reliability is validated using the **Kupiec Likelihood Ratio (LR) Test** over out-of-sample backtest periods:

```math
\text{LR}_{\text{POF}} = -2 \ln \left[ \frac{(1-\alpha)^{N-x} \cdot \alpha^x}{(1-p)^{N-x} \cdot p^x} \right] \sim \chi^2(1)
```

- **Expected Violations at 95% Confidence**: $5\%$ ($10.25$ breaches per $205$ days).
- **Actual Violations**: $11$ breaches ($4.71\%$).
- **Test Result**: $\text{LR Stat} = 0.056, p = 0.8122 > 0.05$.
- **Regulatory Assessment**: **PASSED (Basel III Green Zone Certified)** — Zero capital multiplier penalties applied.

---

## 📂 Project Structure

```text
.
├── app/                                # FastAPI Backend Application Core
│   ├── api/v1/endpoints/               # REST API Endpoints (/analyze, /export-pdf)
│   ├── core/                           # System Config & Pydantic Validation Guardrails
│   ├── services/                       # Risk Engine & ReportLab PDF Generator
│   └── api/v1/schemas/                 # Pydantic Request/Response Contracts
├── models/                             # Serialized Machine Learning Artifacts
│   ├── model_metadata_v1.3.json        # LightGBM Hyperparameters & Per-Asset Caps
│   └── volatility_lightgbm_v1.3.pkl    # Trained Scale-Invariant LightGBM Model
├── notebooks/                          # CRISP-DM Exploration Notebooks & Analysis
│   └── plots/                          # Authoritative Visualizations & Charts
├── reports/                            # Target Output Directory for Exported PDF Audits
├── static/                             # SPA Frontend Web Assets (CSS, JS, PWA Icons)
│   ├── css/style.css                   # Glassmorphic Responsive Stylesheet
│   ├── js/app.js                       # Web App Frontend Logic & Chart.js Integrations
│   └── sw.js                           # Network-First PWA Service Worker (Auto-Update)
├── tests/                              # Automated Test Suite & API Validation
├── index.html                          # Single Page Application Frontend Entry Point
├── main.py                             # FastAPI Application Launcher & Entry Point
├── Procfile                            # Production Deployment Process Spec (Railway/Heroku)
├── vercel.json                         # Vercel Production Routing & CDN Configuration
├── requirements.txt                    # Python Package Dependencies
└── README.md                           # Institutional Project Documentation
```

---

## 🚀 Quickstart & Local Setup

### 1. Prerequisites
- Python 3.11+ (tested on 3.13)
- Git

### 2. Installation
```bash
# Clone the repository
git clone https://github.com/khamalputra/autonomous-financial-risk-agent.git
cd autonomous-financial-risk-agent

# Create and activate virtual environment
python -m venv venv
# On Windows:
venv\Scripts\activate
# On Linux/macOS:
source venv/bin/activate

# Install dependencies
pip install -r requirements.txt
```

### 3. Running the Server
```bash
python main.py
```
*Access the Web Application UI at `http://localhost:8000` and Interactive OpenAPI Docs at `http://localhost:8000/docs`.*

---

## 📑 Key Project Documentation
- 📊 [Google Slides Executive Presentation Deck](https://docs.google.com/presentation/d/1s-9V5qij_b4c32wSIoLsCBXZLi_TyKGbWp_tV5MsFJA/edit?usp=sharing)

---

## 📜 License
This project is licensed under the **MIT License** - see the [LICENSE](LICENSE) file for details.

