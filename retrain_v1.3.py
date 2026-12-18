"""Retrain LightGBM Volatility Model (v1.3) using a scale-invariant log-volatility ratio target.

Target definition:
    y = ln(target_vol_5d / vol_30d)
At inference:
    pred_vol_5d = min(vol_30d * exp(y_hat), asset_class_evt_cap)

This eliminates the tree extrapolation ceiling when predicting high-volatility crypto
assets (BTC-USD, ETH-USD) alongside lower-volatility equities (AAPL, MSFT).
"""

import json
import os
from datetime import datetime

import joblib
import lightgbm as lgb
import numpy as np
import pandas as pd
from sklearn.metrics import mean_absolute_error, root_mean_squared_error

from app.core.config import settings
from app.services.risk_engine import RiskEngineService


def build_multi_asset_dataset(service: RiskEngineService, tickers: list[str], period: str = "5y"):
    prices, source = service.fetch_market_data_with_source(tickers=tickers, period=period)
    print(f"Loaded price data ({source}) with shape {prices.shape}")

    train_frames = []
    test_frames = []
    equity_targets = []
    crypto_targets = []

    for ticker in tickers:
        if ticker not in prices.columns:
            continue
        _, df_feat = service.compute_features(prices, target_ticker=ticker, daily_sent_df=None)
        df_model = df_feat.dropna(subset=service.feature_cols + ["target_vol_5d"]).copy()
        # Guard against near-zero denominators
        valid_mask = (df_model["vol_30d"] > 1e-6) & (df_model["target_vol_5d"] > 1e-6)
        df_model = df_model.loc[valid_mask].copy()

        df_model["ticker"] = ticker
        df_model["is_crypto"] = ticker.upper().endswith("-USD")
        df_model["log_vol_ratio"] = np.clip(
            np.log(df_model["target_vol_5d"] / df_model["vol_30d"]),
            -2.5,
            2.5,
        )

        split_idx = int(len(df_model) * 0.8)
        train_df = df_model.iloc[:split_idx].copy()
        test_df = df_model.iloc[split_idx:].copy()

        train_frames.append(train_df)
        test_frames.append(test_df)

        if ticker.upper().endswith("-USD"):
            crypto_targets.append(train_df["target_vol_5d"].values)
        else:
            equity_targets.append(train_df["target_vol_5d"].values)

        print(f"  {ticker}: train={len(train_df)}, test={len(test_df)}")

    full_train = pd.concat(train_frames, axis=0)
    full_test = pd.concat(test_frames, axis=0)

    evt_cap_equity = float(np.percentile(np.concatenate(equity_targets), 99.5)) if equity_targets else 0.6926
    evt_cap_crypto = float(np.percentile(np.concatenate(crypto_targets), 99.5)) if crypto_targets else 1.25
    return full_train, full_test, evt_cap_equity, evt_cap_crypto


def main():
    service = RiskEngineService()
    tickers = settings.SUPPORTED_TICKERS

    full_train, full_test, evt_cap_equity, evt_cap_crypto = build_multi_asset_dataset(
        service, tickers=tickers, period="5y"
    )

    hyperparams = {
        "objective": "regression",
        "metric": "rmse",
        "boosting_type": "gbdt",
        "n_estimators": 150,
        "learning_rate": 0.05,
        "num_leaves": 31,
        "max_depth": 6,
        "subsample": 0.8,
        "colsample_bytree": 0.8,
        "reg_alpha": 0.1,
        "reg_lambda": 1.0,
        "verbose": -1,
        "random_state": 42,
    }

    model = lgb.LGBMRegressor(**hyperparams)
    model.fit(full_train[service.feature_cols], full_train["log_vol_ratio"])

    # Evaluate reconstructed out-of-sample volatility per asset
    log_ratio_pred = np.clip(model.predict(full_test[service.feature_cols]), -3.0, 3.0)
    caps = np.where(full_test["is_crypto"].values, evt_cap_crypto, evt_cap_equity)
    vol_pred = np.minimum(full_test["vol_30d"].values * np.exp(log_ratio_pred), caps)
    vol_true = full_test["target_vol_5d"].values

    overall_rmse = float(root_mean_squared_error(vol_true, vol_pred))
    overall_mae = float(mean_absolute_error(vol_true, vol_pred))
    print(f"\nOverall Out-of-Sample Reconstructed Volatility -> RMSE: {overall_rmse:.4f}, MAE: {overall_mae:.4f}")
    print(f"EVT Caps (99.5th pct) -> Equity: {evt_cap_equity:.4f} ({evt_cap_equity*100:.2f}%), Crypto: {evt_cap_crypto:.4f} ({evt_cap_crypto*100:.2f}%)")

    per_asset_metrics = {}
    for ticker in tickers:
        mask = (full_test["ticker"] == ticker).values
        if mask.any():
            t_rmse = float(root_mean_squared_error(vol_true[mask], vol_pred[mask]))
            t_mae = float(mean_absolute_error(vol_true[mask], vol_pred[mask]))
            per_asset_metrics[ticker] = {"rmse": round(t_rmse, 4), "mae": round(t_mae, 4)}
            print(f"  {ticker} OOS -> RMSE: {t_rmse:.4f}, MAE: {t_mae:.4f}")

    os.makedirs(settings.MODEL_DIR, exist_ok=True)
    model_path = os.path.join(settings.MODEL_DIR, "volatility_lightgbm_v1.3.pkl")
    meta_path = os.path.join(settings.MODEL_DIR, "model_metadata_v1.3.json")

    joblib.dump(model, model_path)

    metadata = {
        "model_name": "LightGBM_ScaleInvariant_LogVolRatio_Regressor",
        "version": "1.3",
        "target_type": "log_vol_ratio",
        "created_at": datetime.now().isoformat(),
        "trained_tickers": tickers,
        "features": service.feature_cols,
        "evt_cap_threshold": evt_cap_equity,
        "evt_cap_equity": evt_cap_equity,
        "evt_cap_crypto": evt_cap_crypto,
        "best_hyperparameters": hyperparams,
        "test_metrics": {
            "rmse": overall_rmse,
            "mae": overall_mae,
            "per_asset": per_asset_metrics,
        },
    }
    with open(meta_path, "w", encoding="utf-8") as f:
        json.dump(metadata, f, indent=4)

    print(f"\nSaved model to {model_path}")
    print(f"Saved metadata to {meta_path}")


if __name__ == "__main__":
    main()
