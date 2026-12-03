use axum::{
    extract::{Path, State},
    Json,
};
use serde::{Deserialize, Serialize};
use uuid::Uuid;

use crate::{
    config::{AppConfig, AppState},
    errors::{AppError, AppResult},
    utils::response,
};

/// Shared helper to call AI Hub OpenAI-compatible chat completions endpoint.
pub async fn call_ai_hub(
    config: &AppConfig,
    system_prompt: Option<&str>,
    user_prompt: &str,
    max_tokens: u32,
    temperature: f32,
) -> AppResult<String> {
    let client = reqwest::Client::builder()
        .timeout(std::time::Duration::from_secs(25))
        .build()
        .map_err(|_| AppError::InternalServerError)?;

    let mut messages = Vec::new();
    if let Some(sys) = system_prompt {
        messages.push(serde_json::json!({ "role": "system", "content": sys }));
    }
    messages.push(serde_json::json!({ "role": "user", "content": user_prompt }));

    let endpoint = format!("{}/v1/chat/completions", config.ai_hub_url.trim_end_matches('/'));
    let payload = serde_json::json!({
        "model": "gemini-2.5-flash",
        "messages": messages,
        "max_tokens": max_tokens,
        "temperature": temperature
    });

    let res = client
        .post(&endpoint)
        .bearer_auth(&config.ai_hub_api_key)
        .json(&payload)
        .send()
        .await
        .map_err(|e| AppError::BadGateway(format!("Gagal menghubungi AI Hub: {}", e)))?;

    if !res.status().is_success() {
        let txt = res.text().await.unwrap_or_default();
        return Err(AppError::BadGateway(format!("AI Hub error: {}", txt)));
    }

    let json: serde_json::Value = res
        .json()
        .await
        .map_err(|_| AppError::BadGateway("Gagal memproses respon AI Hub".to_string()))?;

    Ok(json["choices"][0]["message"]["content"]
        .as_str()
        .unwrap_or("")
        .trim()
        .to_string())
}

#[derive(Deserialize)]
pub struct AssistantRequest {
    pub message: String,
    pub product_slug: Option<String>,
}

#[derive(sqlx::FromRow)]
struct CatalogItemRow {
    name: String,
    slug: String,
    price: i64,
    stock: i32,
    category: String,
    description: String,
}

/// POST /api/v1/ai/assistant
pub async fn shopping_assistant(
    State(state): State<AppState>,
    Json(body): Json<AssistantRequest>,
) -> AppResult<impl axum::response::IntoResponse> {
    let question = body.message.trim();
    if question.is_empty() {
        return Err(AppError::BadRequest("Pertanyaan tidak boleh kosong".to_string()));
    }
    if question.len() > 800 {
        return Err(AppError::BadRequest("Pertanyaan terlalu panjang (maks 800 karakter)".to_string()));
    }

    let items = sqlx::query_as::<_, CatalogItemRow>(
        "SELECT p.name, p.slug, p.price::bigint AS price, p.stock,
                COALESCE(c.name, 'Umum') AS category,
                LEFT(COALESCE(p.description, ''), 160) AS description
         FROM products p
         LEFT JOIN categories c ON p.category_id = c.id
         WHERE p.is_active = true
         ORDER BY p.created_at DESC
         LIMIT 20",
    )
    .fetch_all(&state.pool)
    .await?;

    let mut catalog_lines = Vec::with_capacity(items.len());
    for item in &items {
        catalog_lines.push(format!(
            "- {} (slug: {}, kategori: {}, harga: Rp{}, stok: {}): {}",
            item.name, item.slug, item.category, item.price, item.stock, item.description
        ));
    }

    let focus_info = if let Some(slug) = body.product_slug.as_deref().map(str::trim).filter(|s| !s.is_empty()) {
        let focused = sqlx::query_as::<_, CatalogItemRow>(
            "SELECT p.name, p.slug, p.price::bigint AS price, p.stock,
                    COALESCE(c.name, 'Umum') AS category,
                    COALESCE(p.description, '') AS description
             FROM products p
             LEFT JOIN categories c ON p.category_id = c.id
             WHERE p.slug = $1 AND p.is_active = true",
        )
        .bind(slug)
        .fetch_optional(&state.pool)
        .await?;

        focused.map(|f| {
            format!(
                "\nProduk yang sedang dilihat pembeli: {} (Rp{}, stok {}, kategori {}): {}",
                f.name, f.price, f.stock, f.category, f.description
            )
        }).unwrap_or_default()
    } else {
        String::new()
    };

    let system_prompt = format!(
        "Kamu adalah Asisten Belanja AI untuk toko online Rusty Shop. Jawablah dalam Bahasa Indonesia yang ramah, ringkas, dan akurat HANYA berdasarkan katalog produk berikut. Jika produk tidak ada di katalog, katakan dengan jujur.\n\nKatalog Produk Aktif:\n{}{}",
        catalog_lines.join("\n"),
        focus_info
    );

    let reply = call_ai_hub(&state.config, Some(&system_prompt), question, 700, 0.5).await?;

    Ok(response::success(serde_json::json!({
        "reply": reply
    })))
}

#[derive(sqlx::FromRow)]
struct ReviewRow {
    rating: i32,
    comment: Option<String>,
    product_name: String,
}

#[derive(Serialize)]
struct ReviewSummaryResponse {
    summary: Option<String>,
    review_count: usize,
}

/// GET /api/v1/products/:id/reviews/summary
pub async fn summarize_reviews(
    State(state): State<AppState>,
    Path(product_id): Path<Uuid>,
) -> AppResult<impl axum::response::IntoResponse> {
    let rows = sqlx::query_as::<_, ReviewRow>(
        "SELECT r.rating, r.comment, p.name AS product_name
         FROM reviews r
         JOIN products p ON p.id = r.product_id
         WHERE r.product_id = $1
         ORDER BY r.created_at DESC
         LIMIT 30",
    )
    .bind(product_id)
    .fetch_all(&state.pool)
    .await?;

    if rows.is_empty() {
        return Ok(response::success(ReviewSummaryResponse {
            summary: None,
            review_count: 0,
        }));
    }

    let product_name = rows[0].product_name.clone();
    let review_lines: Vec<String> = rows
        .iter()
        .map(|r| {
            let text = r.comment.as_deref().unwrap_or("(tanpa komentar)").trim();
            format!("- Rating {}/5: {}", r.rating, text)
        })
        .collect();

    let prompt = format!(
        "Ringkaslah ulasan pembeli untuk produk \"{}\" berikut dalam 2-3 kalimat Bahasa Indonesia yang objektif (sebutkan kelebihan utama dan catatan/kekurangan jika ada):\n\n{}",
        product_name,
        review_lines.join("\n")
    );

    let summary = call_ai_hub(&state.config, None, &prompt, 400, 0.4).await?;

    Ok(response::success(ReviewSummaryResponse {
        summary: Some(summary),
        review_count: rows.len(),
    }))
}
