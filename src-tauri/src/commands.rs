use serde::Serialize;

#[derive(Serialize)]
pub struct AppInfo {
    pub name: String,
    pub version: String,
}

#[tauri::command]
pub fn get_app_info() -> AppInfo {
    AppInfo {
        name: "HealthyGuide".to_string(),
        version: "0.1.0".to_string(),
    }
}

#[tauri::command]
pub fn minimize_to_tray(window: tauri::Window) -> Result<(), String> {
    window.hide().map_err(|e| e.to_string())
}

#[tauri::command]
pub async fn show_desktop_notification(
    app: tauri::AppHandle,
    title: String,
    body: String,
) -> Result<(), String> {
    use tauri_plugin_notification::NotificationExt;

    eprintln!("[Notification] Attempting to show: {}", title);
    app.notification()
        .builder()
        .title(&title)
        .body(&body)
        .sound("default")
        .show()
        .map_err(|e| {
            eprintln!("[Notification] Error: {}", e);
            e.to_string()
        })?;
    eprintln!("[Notification] Sent successfully: {}", title);
    Ok(())
}
