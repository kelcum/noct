use crate::roblox::deeplink::LaunchTarget;
use crate::state::{events, lock, AppState};
use std::sync::atomic::Ordering;
use tauri::image::Image;
use tauri::menu::{CheckMenuItem, Menu, MenuItem, PredefinedMenuItem, Submenu};
use tauri::tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent};
use tauri::{AppHandle, Emitter, Manager, Wry};

pub const TRAY_ID: &str = "noct";

fn build_menu(app: &AppHandle) -> tauri::Result<Menu<Wry>> {
    let state = app.state::<AppState>();
    let running = state.roblox_running.load(Ordering::Relaxed);
    let store = lock(&state.profiles).clone();

    let status = MenuItem::with_id(app, "status", status_line(running, &store.active().name), false, None::<&str>)?;
    let show = MenuItem::with_id(app, "show", "Open NOCT", true, None::<&str>)?;
    let launch = if running {
        MenuItem::with_id(app, "rejoin", "Restart Roblox and rejoin", true, None::<&str>)?
    } else {
        MenuItem::with_id(app, "launch", "Launch Roblox", true, None::<&str>)?
    };
    let shaders_on = state.settings().shaders.enabled;
    let shaders = CheckMenuItem::with_id(app, "shaders", "Shaders", cfg!(windows), shaders_on, None::<&str>)?;
    let profiles = Submenu::with_id(app, "profiles", format!("Profile: {}", store.active().name), true)?;
    for p in &store.profiles {
        let item = CheckMenuItem::with_id(
            app,
            format!("profile:{}", p.id),
            &p.name,
            true,
            p.id == store.active,
            None::<&str>,
        )?;
        profiles.append(&item)?;
    }
    let recent = Submenu::with_id(app, "recent", "Recent games", true)?;
    let visits = lock(&state.history);
    let listed = visits.recent_for_menu(6);
    if listed.is_empty() {
        recent.append(&MenuItem::with_id(app, "recent:none", "Nothing yet", false, None::<&str>)?)?;
    }
    for v in listed {
        let label = v.name.clone().unwrap_or_default();
        recent.append(&MenuItem::with_id(app, format!("visit:{}", v.job_id), label, true, None::<&str>)?)?;
    }
    drop(visits);
    let settings = MenuItem::with_id(app, "settings", "Settings…", true, None::<&str>)?;
    let quit = MenuItem::with_id(app, "quit", "Quit NOCT", true, None::<&str>)?;
    Menu::with_items(
        app,
        &[
            &status,
            &PredefinedMenuItem::separator(app)?,
            &show,
            &launch,
            &recent,
            &PredefinedMenuItem::separator(app)?,
            &profiles,
            &shaders,
            &settings,
            &PredefinedMenuItem::separator(app)?,
            &quit,
        ],
    )
}

fn status_line(running: bool, profile: &str) -> String {
    if running {
        format!("Roblox is running · {profile}")
    } else {
        format!("Ready · {profile} profile")
    }
}

fn tooltip(app: &AppHandle) -> String {
    let state = app.state::<AppState>();
    let running = state.roblox_running.load(Ordering::Relaxed);
    let profile = lock(&state.profiles).active().name.clone();
    let available = matches!(*lock(&state.update), crate::updates::UpdateState::Available { .. });
    let suffix = if available { " · Update available" } else { "" };
    format!("NOCT\n{}{suffix}", status_line(running, &profile))
}

fn tray_image(running: bool, update: bool, template: bool) -> tauri::Result<Image<'static>> {
    let bytes: &[u8] = match (running, update, template) {
        (false, false, true) => include_bytes!("../icons/tray-template.png"),
        (false, true, true) => include_bytes!("../icons/tray-template-update.png"),
        (false, false, false) => include_bytes!("../icons/tray.png"),
        (false, true, false) => include_bytes!("../icons/tray-update.png"),
        (true, false, _) => include_bytes!("../icons/tray-running.png"),
        (true, true, _) => include_bytes!("../icons/tray-running-update.png"),
    };
    Image::from_bytes(bytes)
}

fn current_image(app: &AppHandle) -> tauri::Result<(Image<'static>, bool)> {
    let state = app.state::<AppState>();
    let running = state.roblox_running.load(Ordering::Relaxed);
    let update = matches!(*lock(&state.update), crate::updates::UpdateState::Available { .. });
    let template = cfg!(target_os = "macos") && !running;
    Ok((tray_image(running, update, template)?, template))
}

pub fn refresh_icon(app: &AppHandle) {
    if let Some(tray) = app.tray_by_id(TRAY_ID) {
        let result = current_image(app).and_then(|(image, template)| {
            if template {
                tray.set_icon_templated(Some(image))
            } else {
                tray.set_icon(Some(image))
            }
        });
        if let Err(e) = result {
            log::warn!("Couldn't update the tray icon: {e}");
        }
        let _ = tray.set_tooltip(Some(tooltip(app)));
    }
}

pub fn create(app: &AppHandle) -> tauri::Result<()> {
    let mac = cfg!(target_os = "macos");
    let (image, template) = current_image(app)?;
    let builder = TrayIconBuilder::with_id(TRAY_ID);
    let builder = if template { builder.icon_templated(image) } else { builder.icon(image) };
    builder
        .tooltip(tooltip(app))
        .menu(&build_menu(app)?)
        .show_menu_on_left_click(mac)
        .on_menu_event(|app, event| on_menu(app, event.id().as_ref()))
        .on_tray_icon_event(move |tray, event| {
            if let TrayIconEvent::Click { button: MouseButton::Left, button_state: MouseButtonState::Up, .. } = event {
                if !mac {
                    show_main(tray.app_handle());
                }
            }
        })
        .build(app)?;
    Ok(())
}

pub fn refresh(app: &AppHandle) {
    if let Some(tray) = app.tray_by_id(TRAY_ID) {
        match build_menu(app) {
            Ok(menu) => {
                let _ = tray.set_menu(Some(menu));
            }
            Err(e) => log::warn!("Couldn't rebuild the tray menu: {e}"),
        }
        refresh_icon(app);
    }
}

pub fn set_shown(app: &AppHandle, shown: bool) {
    if let Some(tray) = app.tray_by_id(TRAY_ID) {
        let _ = tray.set_visible(shown);
    }
}

pub fn show_main(app: &AppHandle) {
    set_shown(app, true);
    if let Some(w) = app.get_webview_window("main") {
        let _ = w.unminimize();
        let _ = w.show();
        let _ = w.set_focus();
    }
}

pub fn quit(app: &AppHandle) {
    let state = app.state::<AppState>();
    state.quitting.store(true, Ordering::Relaxed);
    lock(&state.monitor).handle = None;
    if let Some(p) = lock(&state.presence).take() {
        p.shutdown();
    }
    log::info!("NOCT is quitting");
    log::logger().flush();
    app.exit(0);
}

fn on_menu(app: &AppHandle, id: &str) {
    match id {
        "show" => show_main(app),
        "launch" => {
            if let Err(problem) = crate::session::begin(app.clone(), LaunchTarget::App) {
                show_main(app);
                let state = app.state::<AppState>();
                state.set_launch(app, crate::state::LaunchStatus::Failed { problem });
            }
        }
        "rejoin" => {
            let state = app.state::<AppState>();
            if let Err(problem) = crate::commands::roblox_restart(app.clone(), state, None, true) {
                show_main(app);
                app.state::<AppState>().set_launch(app, crate::state::LaunchStatus::Failed { problem });
            }
        }
        "shaders" => {
            let state = app.state::<AppState>();
            let on = !state.settings().shaders.enabled;
            let patch = serde_json::json!({ "shaders": { "enabled": on } });
            if let Err(e) = crate::commands::settings_update(app.clone(), state, patch) {
                log::warn!("Couldn't switch shaders: {e}");
            }
        }
        "settings" => {
            show_main(app);
            let _ = app.emit(events::NAVIGATE, "settings");
        }
        "quit" => quit(app),
        other => {
            if let Some(job_id) = other.strip_prefix("visit:") {
                let state = app.state::<AppState>();
                let target =
                    lock(&state.history).visits.iter().find(|v| v.job_id == job_id).map(|v| LaunchTarget::Experience {
                        place_id: v.place_id,
                        game_instance_id: (v.kind == crate::roblox::activity::ServerKind::Public)
                            .then(|| v.job_id.clone()),
                        link_code: None,
                        launch_data: None,
                    });
                let Some(target) = target else { return };
                let running = state.roblox_running.load(Ordering::Relaxed);
                let started = if running {
                    crate::session::begin_restart(app.clone(), target)
                } else {
                    crate::session::begin(app.clone(), target)
                };
                if let Err(problem) = started {
                    show_main(app);
                    app.state::<AppState>().set_launch(app, crate::state::LaunchStatus::Failed { problem });
                }
                return;
            }
            if let Some(profile) = other.strip_prefix("profile:") {
                let state = app.state::<AppState>();
                let ok = lock(&state.profiles).set_active(profile).is_ok();
                if ok {
                    let _ = state.save_profiles();
                    let store = lock(&state.profiles).clone();
                    let _ = app.emit(events::PROFILES, &store);
                    state.refresh_presence();
                }
                refresh(app);
            }
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn tray_states_are_distinct() {
        for template in [false, true] {
            let mut images = std::collections::HashSet::new();
            for running in [false, true] {
                for update in [false, true] {
                    let image = tray_image(running, update, template).unwrap();
                    assert_eq!((image.width(), image.height()), (64, 64));
                    assert!(images.insert(image.rgba().to_vec()));
                }
            }
        }
    }
}
