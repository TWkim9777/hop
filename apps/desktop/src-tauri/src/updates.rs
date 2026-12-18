use serde::Serialize;
use tauri::{AppHandle, Manager};

use crate::state::AppState;

#[allow(dead_code)]
#[derive(Debug, Clone, Serialize, PartialEq, Eq, Default)]
#[serde(tag = "status", rename_all = "camelCase")]
pub enum UpdateNoticeState {
    #[default]
    Idle,
    Available {
        version: String,
    },
    Downloading {
        version: String,
        #[serde(rename = "downloadedBytes")]
        downloaded_bytes: u64,
        #[serde(rename = "totalBytes")]
        total_bytes: Option<u64>,
    },
    Ready {
        version: String,
    },
    Error {
        version: String,
        message: String,
    },
}

#[derive(Default)]
pub struct UpdateManagerState {
    notice: UpdateNoticeState,
}

impl UpdateManagerState {
    pub fn current_notice(&self) -> UpdateNoticeState {
        self.notice.clone()
    }
}

pub fn install_startup_update_check(_app: &AppHandle) {
    // 원본 HOP 자동 업데이트 비활성화 (twkim9777/hop 릴리스 알림은 프론트엔드에서 표시)
}

#[tauri::command]
pub fn get_update_state(app: AppHandle) -> Result<UpdateNoticeState, String> {
    Ok(app
        .state::<AppState>()
        .updater
        .lock()
        .map_err(|_| crate::ui_text::text("update.lockFailed").to_string())?
        .current_notice())
}

#[tauri::command]
pub fn start_update_install(_app: AppHandle) -> Result<(), String> {
    Err("자동 설치는 사용하지 않습니다. GitHub Releases에서 직접 받아 주세요.".to_string())
}

#[tauri::command]
pub fn restart_to_apply_update(_app: AppHandle) -> Result<(), String> {
    Err("자동 설치는 사용하지 않습니다.".to_string())
}