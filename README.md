# 🛡️ Autonomous Financial & Market Risk Intelligence Agent (v1.3)

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![Python 3.11+](https://img.shields.io/badge/Python-3.11+-blue.svg)](https://www.python.org/downloads/)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.110+-009688.svg)](https://fastapi.tiangolo.com/)
[![LightGBM](https://img.shields.io/badge/LightGBM-4.3+-green.svg)](https://lightgbm.readthedocs.io/)
[![Basel III Certified](https://img.shields.io/badge/Basel_III-Green_Zone_Certified-success.svg)](#-regulatory-backtesting--basel-iii-certification)
[![Deployment](https://img.shields.io/badge/Deployment-Vercel_%2B_Railway-purple.svg)](#-deployment--cloud-architecture)

An enterprise-grade, autonomous Quantitative Risk Intelligence Terminal designed under the **CRISP-DM Standard**. The system combines **Filtered Historical Simulation (FHS)**, **Scale-Invariant LightGBM Volatility Forecasting** (`ln(vol_5d / vol_30d)`), **Asset-Class Empirical Percentile Caps** (`74.97%` Equities / `186.70%` Crypto), and real-time **VADER News Sentiment Analysis** to deliver backtested 1-Day 95% Value-at-Risk (VaR) and Expected Shortfall (CVaR) across Mega-Cap Equities and Cryptocurrencies.

---

## 📌 Executive Summary & Core Value Proposition

Modern financial market risk management requires the synthesis of non-linear asset price dynamics and real-time qualitative sentiment. Traditional parametric volatility models and unadjusted historical simulations underperform during extreme market shocks, leading to capital under-allocation and regulatory penalties.

### Key Innovations & Benchmarks:
1. **CRISP-DM Standardized Pipeline**: Fully audited 6-phase CRISP-DM methodology covering 5 years of historical diagnostics (with 3-year rolling out-of-sample inference & backtesting).
2. **Scale-Invariant LightGBM Volatility Regressor**: Trained multi-asset on `AAPL`, `MSFT`, `BTC-USD`, and `ETH-USD` using `ln(target_vol_5d / vol_30d)` to eliminate tree extrapolation ceilings across equities and crypto.
3. **Asset-Class Empirical Percentile Capping**: Applies separate 99.5th percentile training caps (**74.97%** for Equities, **186.70%** for Crypto) to prevent extrapolation collapse during extreme market shocks.
4. **Basel III Regulatory Backtesting**: Passes the **Kupiec Proportion of Failures (POF) Likelihood Ratio Test (`p > 0.05`)**, firmly placing the engine in the **Basel III Green Zone**.
5. **Zero Lookahead Bias Sentiment Integration**: Enforces a strict `t-1` lag shift on NLTK VADER financial news sentiment to eliminate future information leakage.

---

## 📊 Portfolio Benchmarks & Statistical Diagnostics

The model is trained chronologically (`80/20` per asset: **4,814 train rows / 1,206 test rows**) across a 4-asset multi-asset portfolio using 5 years of historical data (`2021-12-18` to `2026-12-18`):

| Asset | Archetype | Trading Days | Ann. Volatility | Excess Kurtosis | EVT Cap (99.5%) | OOS RMSE | OOS MAE |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| **AAPL** | Mega-Cap Tech Equity | 252 | 27.87% | 5.82 (Fat-Tail) | 74.97% | 0.1297 | 0.0983 |
| **MSFT** | Tech Growth Equity | 252 | 28.56% | 5.77 (Fat-Tail) | 74.97% | 0.2014 | 0.1421 |
| **BTC-USD** | Macro Crypto Benchmark | 365 | 51.28% | 4.99 (Fat-Tail) | 186.70% | 0.2754 | 0.1703 |
| **ETH-USD** | High-Beta Crypto Asset | 365 | 68.34% | 4.19 (Fat-Tail) | 186.70% | 0.3278 | 0.2296 |

- **Overall Out-of-Sample Model Performance:** `RMSE = 0.2572` | `MAE = 0.1677` (source: `models/model_metadata_v1.3.json`).

---

## 🏗️ System Architecture & Cloud Deployment Topology

The application utilizes a fully decoupled architecture with clean History API routes (`/`, `/compliance`, `/model-specs`, `/guide`) for fast inference and executive reporting:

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
│  Python 3.13 • FastAPI • Uvicorn • Threadpool + TTL Cache (300s)       │
├──────────────────────────────────┬─────────────────────────────────────┤
│  ├── [ Risk Engine ]             │ Scale-Invariant LightGBM + FHS      │
│  ├── [ EVT & Spot Guardrails ]   │ Eq 74.97% / Cryp 186.70% / 100% Cap │
│  ├── [ NLP Sentiment Stream ]    │ VADER News Feed (Strict t-1 Shift)  │
│  ├── [ Security & Governance ]   │ Explicit CORS + Pydantic Allowlist  │
│  └── [ PDF Audit Exporter ]      │ Dynamic ReportLab In-Memory PDF     │
└──────────────────────────────────┴─────────────────────────────────────┘
```

---

## ⚙️ Mathematical & Quantitative Methodologies

### 1. Volatility Scaling & LightGBM Regressor
Daily asset log-returns `r_t = ln(P_t / P_{t-1})` are used to compute rolling sample standard deviation volatility (annualized by `252` trading days for equities and `365` for crypto). LightGBM predicts conditional volatility using a 9-feature matrix, capped at the 99.5th percentile threshold:

```math
\hat{\sigma}_{t+1} = \min\left(\text{vol}_{30d} \cdot \exp(\text{LightGBM}(X_{t-1})),\; \text{Cap}_{\text{asset}}\right)
```

*Where **Cap** = `0.7497` (**74.97%**) for Equities and `1.8670` (**186.70%**) for Crypto.*

### 2. Data Dictionary (9 Predictor Features & Target)
All 9 predictor features are shifted by 1 trading day (`shift(1)`) to enforce zero lookahead bias:

| Feature / Target | Role | Formula / Definition | Guardrail / Range | Business Meaning |
| :--- | :--- | :--- | :--- | :--- |
| `return_lag1` | Predictor | `ln(P_{t-1} / P_{t-2})` | `dropna()` per ticker | Latest daily return shock |
| `vol_7d` | Predictor | `std(r, 7d) * sqrt(D)` | `D=252` (Eq) / `365` (Cryp) | Short-term weekly volatility |
| `vol_14d` | Predictor | `std(r, 14d) * sqrt(D)` | `D=252` (Eq) / `365` (Cryp) | Medium-term 2-week volatility |
| `vol_30d` | Predictor | `std(r, 30d) * sqrt(D)` | Filter `> 1e-6` | Monthly baseline & ratio denominator |
| `rsi_14` | Predictor | RSI-14 on log-returns | `[0, 100]` | Return momentum strength |
| `macd` | Predictor | `EMA12(r) - EMA26(r)` | Continuous | Short vs long momentum trend shift |
| `real_sent_compound` | Predictor | VADER compound / return-shock proxy | `[-1.0, +1.0]` | Net positive/negative news sentiment |
| `real_neg_ratio` | Predictor | Negative news ratio / `I(r_{t-1} < -1%)` | `[0, 1]` | Negative sentiment regime intensity |
| `real_sent_vol_inter` | Predictor | `real_neg_ratio * vol_7d` | `>= 0` | Compounding shock: bad news x high vol |
| `log_vol_ratio` | Target | `ln(target_vol_5d / vol_30d)` | Clip `[-2.5, 2.5]` train / `[-3, 3]` infer | Scale-invariant 5-day risk expansion |

### 3. Filtered Historical Simulation (FHS) VaR & Expected Shortfall (CVaR)

```math
\text{VaR}_{0.95}(P) = -\text{Quantile}_{0.05} \left( \sum w_i \cdot \hat{\sigma}_{i,t+1} \cdot e_{i,\tau} \right) \times P_{\text{portfolio}}
```

```math
\text{CVaR}_{0.95}(P) = \mathbb{E}[L \mid L \ge \text{VaR}_{0.95}(P)]
```

---

## 🧪 Regulatory Backtesting & Basel III Certification

Model reliability is validated dynamically per asset and confidence level (`90%`, `95%`, `99%`) using the **Kupiec Proportion of Failures (POF) Likelihood Ratio (LR) Test** over the 3-year rolling out-of-sample backtest window:

```math
\text{LR}_{\text{POF}} = -2 \ln \left[ \frac{(1-\alpha)^{N-x} \cdot \alpha^x}{(1-p)^{N-x} \cdot p^x} \right] \sim \chi^2(1)
```

- **Multi-Quantile Compliance Matrix**: Evaluates `90%`, `95%`, and `99%` VaR confidence levels simultaneously (`expected violation rate` vs `observed violation rate`).
- **Basel III Traffic Light Classification**:
  - **Green Zone (`p > 0.05` | `LR < 3.841`)**: Passed, model calibrated accurately.
  - **Yellow Zone (`0.01 < p <= 0.05` | `3.841 <= LR < 6.635`)**: Warning, elevated breach frequency.
  - **Red Zone (`p <= 0.01` | `LR >= 6.635`)**: Failed, model requires recalibration.
- **Dynamic PDF Certification**: In-memory ReportLab PDF audits reflect actual `basel_zone`, `kupiec_p_value`, `kupiec_pof_stat`, and `data_source` status in real time.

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
├── notebooks/                          # CRISP-DM Exploration Notebook & Plots
│   ├── 01_CRISP_DM_Market_Risk_Volatility_Modeling.ipynb
│   └── plots/                          # Authoritative Visualizations & Charts
├── static/                             # SPA Frontend Web Assets (CSS, JS, PWA Icons)
│   ├── css/style.css                   # Responsive Glassmorphic Stylesheet
│   ├── js/app.js                       # Frontend Logic, Chart.js & Interactive Help
│   └── sw.js                           # Network-First PWA Service Worker
├── tests/                              # Automated Mocked Test Suite
│   └── test_api.py                     # API, CORS, PDF Content & Fallback Tests
├── Dockerfile                          # Non-Root Production Container (Python 3.13)
├── index.html                          # PWA Entry Point + Interactive 6-Concept Glossary
├── main.py                             # FastAPI Application Launcher & Entry Point
├── Procfile                            # Production Deployment Process Spec (Railway)
├── retrain_v1.3.py                     # Multi-Asset Scale-Invariant Training Script
├── requirements.txt                    # Production Python Dependencies
├── requirements-dev.txt                # Dev/Test Dependencies (pytest, httpx, pypdf)
├── vercel.json                         # Vercel Production Routing & CDN Configuration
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

### 3. Running the Server & Tests
```bash
# Start FastAPI server (http://localhost:8000 | Docs: http://localhost:8000/docs)
python main.py

# Run automated test suite (12 mocked unit & integration tests)
pip install -r requirements-dev.txt
python -m pytest tests/test_api.py -q
```

---

## 📑 Key Project Documentation & Live Demo
- 🌐 **Live Web App (Vercel PWA):** [https://autonomous-financial-risk-agent.vercel.app/](https://autonomous-financial-risk-agent.vercel.app/)
- 📊 **Presentation Deck:** [Google Slides Executive Presentation Deck](https://docs.google.com/presentation/d/1JLO14plqRl_PLyQRQ3jDJH_cnPMkvysCP2mw9YrTG7Y/edit?usp=sharing)

---

## 📜 License
This project is licensed under the **MIT License** - see the [LICENSE](LICENSE) file for details.

