use axum::{extract::State, Json};
use chrono::{DateTime, Utc};
use serde::{Deserialize, Serialize};
use uuid::Uuid;
use validator::Validate;

use crate::{
    config::AppState,
    dto::auth::{AuthResponse, LoginRequest, RegisterRequest, UserInfo},
    errors::{AppError, AppResult},
    models::user::UserRole,
    utils::{
        jwt::generate_token,
        password::{hash_password, verify_password},
        response,
    },
};

// ── Row structs ───────────────────────────────────────────────────────────────

#[derive(sqlx::FromRow)]
struct UserRow {
    id: Uuid,
    name: String,
    email: String,
    password: String,
    phone: Option<String>,
    role: UserRole,
    is_active: bool,
}

#[derive(sqlx::FromRow)]
struct UserInsertRow {
    id: Uuid,
    name: String,
    email: String,
    phone: Option<String>,
    role: UserRole,
}

#[derive(sqlx::FromRow, Serialize)]
struct UserMeRow {
    id: Uuid,
    name: String,
    email: String,
    phone: Option<String>,
    role: UserRole,
    is_active: bool,
    created_at: DateTime<Utc>,
}

// ── Handlers ──────────────────────────────────────────────────────────────────

pub async fn register(
    State(state): State<AppState>,
    Json(body): Json<RegisterRequest>,
) -> AppResult<impl axum::response::IntoResponse> {
    body.validate().map_err(|e| AppError::BadRequest(e.to_string()))?;

    let existing = sqlx::query_scalar::<_, i64>(
        "SELECT COUNT(*) FROM users WHERE email = $1",
    )
    .bind(&body.email)
    .fetch_one(&state.pool)
    .await?;

    if existing > 0 {
        return Err(AppError::Conflict("Email already registered".to_string()));
    }

    let hashed = hash_password(&body.password).map_err(|_| AppError::InternalServerError)?;

    let user = sqlx::query_as::<_, UserInsertRow>(
        "INSERT INTO users (name, email, password, phone, role)
         VALUES ($1, $2, $3, $4, 'user')
         RETURNING id, name, email, phone, role",
    )
    .bind(&body.name)
    .bind(&body.email)
    .bind(&hashed)
    .bind(&body.phone)
    .fetch_one(&state.pool)
    .await?;

    let token = generate_token(
        user.id,
        &user.email,
        &user.role,
        &state.config.jwt_secret,
        state.config.jwt_expires_days,
    )
    .map_err(|e| { tracing::error!("generate_token (register) failed: {:?}", e); AppError::InternalServerError })?;
    crate::utils::email::send_welcome(
        &state.config,
        &user.email,
        &user.name,
        &state.config.frontend_url,
    );

    Ok(response::created(AuthResponse {
        token,
        user: UserInfo {
            id: user.id.to_string(),
            name: user.name,
            email: user.email,
            phone: user.phone,
            role: user.role.to_string(),
        },
    }))
}

pub async fn login(
    State(state): State<AppState>,
    Json(body): Json<LoginRequest>,
) -> AppResult<impl axum::response::IntoResponse> {
    body.validate().map_err(|e| AppError::BadRequest(e.to_string()))?;

    let user = sqlx::query_as::<_, UserRow>(
        "SELECT id, name, email, password, phone, role, is_active
         FROM users WHERE email = $1",
    )
    .bind(&body.email)
    .fetch_optional(&state.pool)
    .await?
    .ok_or_else(|| AppError::Unauthorized("Invalid email or password".to_string()))?;

    if !user.is_active {
        return Err(AppError::Unauthorized("Account is disabled".to_string()));
    }

    let valid = verify_password(&body.password, &user.password)
        .map_err(|_| AppError::InternalServerError)?;

    if !valid {
        return Err(AppError::Unauthorized("Invalid email or password".to_string()));
    }

    let token = generate_token(
        user.id,
        &user.email,
        &user.role,
        &state.config.jwt_secret,
        state.config.jwt_expires_days,
    )
    .map_err(|e| { tracing::error!("generate_token (login) failed: {:?}", e); AppError::InternalServerError })?;

    Ok(response::success(AuthResponse {
        token,
        user: UserInfo {
            id: user.id.to_string(),
            name: user.name,
            email: user.email,
            phone: user.phone,
            role: user.role.to_string(),
        },
    }))
}

pub async fn me(
    State(state): State<AppState>,
    axum::Extension(claims): axum::Extension<crate::utils::jwt::Claims>,
) -> AppResult<impl axum::response::IntoResponse> {
    let user_id: Uuid = claims
        .sub
        .parse()
        .map_err(|_| AppError::Unauthorized("Invalid token".to_string()))?;

    let user = sqlx::query_as::<_, UserMeRow>(
        "SELECT id, name, email, phone, role, is_active, created_at
         FROM users WHERE id = $1",
    )
    .bind(user_id)
    .fetch_optional(&state.pool)
    .await?
    .ok_or_else(|| AppError::NotFound("User not found".to_string()))?;

    Ok(response::success(user))
}

// ── AuthHub SSO ──────────────────────────────────────────────────────────────

#[derive(Serialize)]
pub struct AuthHubConfigResponse {
    pub enabled: bool,
    pub authorize_url: String,
    pub client_id: String,
}

#[derive(Deserialize)]
pub struct AuthHubCallbackRequest {
    pub code: String,
    pub redirect_uri: String,
}

#[derive(Deserialize)]
struct AuthHubTokenResponse {
    user: Option<AuthHubUser>,
    #[serde(rename = "accessToken", alias = "access_token")]
    access_token: Option<String>,
}

#[derive(Deserialize)]
struct AuthHubUser {
    email: String,
    name: Option<String>,
    role: Option<String>,
    #[serde(rename = "appRole", alias = "app_role")]
    app_role: Option<String>,
    #[serde(rename = "globalRole", alias = "global_role")]
    global_role: Option<String>,
}

pub async fn authhub_config(
    State(state): State<AppState>,
) -> AppResult<impl axum::response::IntoResponse> {
    let base = state.config.authhub_url.trim_end_matches('/');
    Ok(response::success(AuthHubConfigResponse {
        enabled: !state.config.authhub_client_id.is_empty()
            && !state.config.authhub_client_secret.is_empty(),
        authorize_url: format!("{base}/oauth/authorize"),
        client_id: state.config.authhub_client_id.clone(),
    }))
}

pub async fn authhub_callback(
    State(state): State<AppState>,
    Json(body): Json<AuthHubCallbackRequest>,
) -> AppResult<impl axum::response::IntoResponse> {
    if body.code.trim().is_empty() {
        return Err(AppError::BadRequest("Authorization code is required".to_string()));
    }
    if state.config.authhub_client_id.is_empty() || state.config.authhub_client_secret.is_empty() {
        return Err(AppError::BadRequest("AuthHub SSO is not configured".to_string()));
    }

    let internal_base = state.config.authhub_internal_url.trim_end_matches('/');
    let client = reqwest::Client::builder()
        .timeout(std::time::Duration::from_secs(15))
        .build()
        .map_err(|e| {
            tracing::error!("reqwest client init failed: {:?}", e);
            AppError::InternalServerError
        })?;

    let token_res = client
        .post(format!("{internal_base}/api/v1/auth/token"))
        .json(&serde_json::json!({
            "grantType": "authorization_code",
            "code": body.code.trim(),
            "clientId": state.config.authhub_client_id,
            "clientSecret": state.config.authhub_client_secret,
            "redirectUri": body.redirect_uri.trim(),
        }))
        .send()
        .await
        .map_err(|e| {
            tracing::error!("AuthHub token exchange request failed: {:?}", e);
            AppError::BadGateway("Failed to reach AuthHub".to_string())
        })?;

    if !token_res.status().is_success() {
        let status = token_res.status();
        let text = token_res.text().await.unwrap_or_default();
        tracing::warn!("AuthHub token exchange rejected ({}): {}", status, text);
        return Err(AppError::Unauthorized("AuthHub SSO verification failed".to_string()));
    }

    let token_data: AuthHubTokenResponse = token_res.json().await.map_err(|e| {
        tracing::error!("AuthHub token response parse failed: {:?}", e);
        AppError::BadGateway("Invalid response from AuthHub".to_string())
    })?;

    let sso_user = match token_data.user {
        Some(u) => u,
        None => {
            let access_token = token_data.access_token.ok_or_else(|| {
                AppError::BadGateway("AuthHub response missing user and access_token".to_string())
            })?;
            let me_res = client
                .get(format!("{internal_base}/api/v1/auth/me"))
                .bearer_auth(&access_token)
                .send()
                .await
                .map_err(|e| {
                    tracing::error!("AuthHub /me request failed: {:?}", e);
                    AppError::BadGateway("Failed to fetch AuthHub profile".to_string())
                })?;
            if !me_res.status().is_success() {
                return Err(AppError::Unauthorized("Failed to load AuthHub profile".to_string()));
            }
            me_res.json::<AuthHubUser>().await.map_err(|e| {
                tracing::error!("AuthHub /me parse failed: {:?}", e);
                AppError::BadGateway("Invalid AuthHub profile response".to_string())
            })?
        }
    };

    let email = sso_user.email.trim().to_lowercase();
    if email.is_empty() {
        return Err(AppError::BadGateway("AuthHub user email is empty".to_string()));
    }

    let existing = sqlx::query_as::<_, UserRow>(
        "SELECT id, name, email, password, phone, role, is_active FROM users WHERE email = $1",
    )
    .bind(&email)
    .fetch_optional(&state.pool)
    .await?;

    let user_info = if let Some(user) = existing {
        if !user.is_active {
            return Err(AppError::Forbidden("Account is deactivated".to_string()));
        }
        let _ = &user.password;
        UserInsertRow {
            id: user.id,
            name: user.name,
            email: user.email,
            phone: user.phone,
            role: user.role,
        }
    } else {
        let display_name = sso_user
            .name
            .as_deref()
            .map(str::trim)
            .filter(|s| !s.is_empty())
            .unwrap_or_else(|| email.split('@').next().unwrap_or("User"))
            .to_string();
        let effective_role = sso_user
            .app_role
            .as_deref()
            .or(sso_user.global_role.as_deref())
            .or(sso_user.role.as_deref())
            .map(|r| r.to_lowercase());
        let role = match effective_role.as_deref() {
            Some("admin") | Some("superadmin") => UserRole::Admin,
            _ => UserRole::User,
        };
        let random_pw = hash_password(&Uuid::new_v4().to_string()).map_err(|e| {
            tracing::error!("hash_password (authhub_callback) failed: {:?}", e);
            AppError::InternalServerError
        })?;

        sqlx::query_as::<_, UserInsertRow>(
            "INSERT INTO users (name, email, password, role, is_active)
             VALUES ($1, $2, $3, $4, true)
             RETURNING id, name, email, phone, role",
        )
        .bind(&display_name)
        .bind(&email)
        .bind(&random_pw)
        .bind(&role)
        .fetch_one(&state.pool)
        .await?
    };

    let token = generate_token(
        user_info.id,
        &user_info.email,
        &user_info.role,
        &state.config.jwt_secret,
        state.config.jwt_expires_days,
    )
    .map_err(|e| {
        tracing::error!("generate_token (authhub_callback) failed: {:?}", e);
        AppError::InternalServerError
    })?;

    Ok(response::success(AuthResponse {
        token,
        user: UserInfo {
            id: user_info.id.to_string(),
            name: user_info.name,
            email: user_info.email,
            phone: user_info.phone,
            role: user_info.role.to_string(),
        },
    }))
}
