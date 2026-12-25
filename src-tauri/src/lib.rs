mod login_navegador;
use tauri::Manager;

// Learn more about Tauri commands at https://tauri.app/develop/calling-rust/
#[tauri::command]
fn greet(name: &str) -> String {
    format!("Hello, {}! You've been greeted from Rust!", name)
}

/// Chamado pela splash quando termina:
/// mostra a janela principal maximizada e fecha a splash.
#[tauri::command]
fn fechar_splash(app: tauri::AppHandle) {
    if let Some(principal) = app.get_webview_window("main") {
        let _ = principal.maximize();
        let _ = principal.show();
        let _ = principal.set_focus();
    }
    if let Some(splash) = app.get_webview_window("splashscreen") {
        let _ = splash.close();
    }
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_updater::Builder::new().build())
        .manage(login_navegador::LoginNavegadorEstado::default())
        .plugin(
            tauri_plugin_window_state::Builder::default()
                .with_state_flags(
                    tauri_plugin_window_state::StateFlags::all()
                        & !tauri_plugin_window_state::StateFlags::VISIBLE,
                )
                .with_denylist(&["splashscreen"])
                .build(),
        )
        .plugin(tauri_plugin_store::Builder::new().build())
        .plugin(tauri_plugin_process::init())
        .plugin(tauri_plugin_notification::init())
        .plugin(tauri_plugin_fs::init())
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_opener::init())
        .invoke_handler(tauri::generate_handler![
            greet,
            fechar_splash,
            login_navegador::iniciar_login_navegador,
            login_navegador::cancelar_login_navegador,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
