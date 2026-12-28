// No console window beside the app on Windows.
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

/// The only outside pages the app ever links to.
const HOME: &str = "https://github.com/DanSaren/clefling";

/// Opens a link of our own in the system browser.
#[tauri::command]
fn open_link(url: String) -> Result<(), String> {
    if url != HOME && !url.starts_with(&format!("{HOME}/")) {
        return Err("not a Clefling link".into());
    }
    tauri_plugin_opener::open_url(url, None::<&str>).map_err(|e| e.to_string())
}

fn main() {
    // Clefling draws a few flat shapes. WebKitGTK's GPU path costs about 170 MB more
    // on machines without a graphics card, and shows an empty window with some NVIDIA
    // drivers, so it stays off unless somebody asks for it.
    #[cfg(target_os = "linux")]
    if std::env::var_os("WEBKIT_DISABLE_DMABUF_RENDERER").is_none() {
        std::env::set_var("WEBKIT_DISABLE_DMABUF_RENDERER", "1");
    }

    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![open_link])
        .run(tauri::generate_context!())
        .expect("Clefling could not open its window");
}
