<p align="center"><img src="assets/branding/social-preview.png" width="100%" alt="NOCT · Roblox, tuned and verified"></p>

<p align="center"><strong>Roblox, tuned and verified.</strong><br>
A fast, private Roblox launcher for Windows and macOS.</p>

<p align="center">
  <a href="https://xan.gripe/noct">Website</a> ·
  <a href="https://xan.gripe/noct#download">Download</a> ·
  <a href="CHANGELOG.md">Changelog</a> ·
  <a href="SECURITY.md">Security</a>
</p>

<p align="center"><img src="docs/screenshots/home.png" alt="NOCT's Home page: the game being played as a big picture, four recent games beside it and a box to join any game" width="860"></p>

---

## What changed in 0.5.0

A new look. Your recent games open up as big pictures you can flip through, with play, rejoin and copy link on each one. Pages are along the top, and a bar at the bottom shows Roblox, live numbers and the last flag check on every page. Recap adds up your hours, top games and streak, and the window dresses up for Halloween, Christmas and New Year's.

## Why NOCT

In September 2025 Roblox started ignoring every local Fast Flag that isn't on
its [published allowlist](https://devforum.roblox.com/t/allowlist-for-local-client-configuration-via-fast-flags/3966569).
Most "FPS boost" flag lists stopped doing anything overnight, and launchers
kept showing them anyway.

NOCT only offers what Roblox still accepts, and then **checks**: after every
launch it reads Roblox's own log, which records each flag it loaded and each
one it denied, and shows you the result per flag and per Roblox version.

It never promises frame rates. It shows what it measured, and a dash when it
can't measure something.

## Features

- **Launch** the Roblox app, or join a game from a place ID, game link,
  private-server link or `roblox://` link. NOCT follows Roblox through its
  own self-updates and tells you, in plain language, if Roblox closes or never
  opens. Already playing? *Restart and rejoin* force-quits Roblox and puts
  you back in the same server. While Roblox runs, NOCT can stay, minimize, hide in the tray or
  leave the taskbar and tray completely.
- **Older Roblox versions**: pick a version from one to several releases back
  from the bar at the bottom. It's downloaded from Roblox (on a Mac, checked against Apple's
  signature), kept in NOCT's own folder and launched from NOCT, so your
  normal Roblox install isn't changed and you can go back any time. Roblox only
  lets recent versions join games, so NOCT tells you when one is too old
  (error 280 or a blank window) and marks it and older ones as too old.
- **Now playing and Recent games**: the game and server you're in (with the
  server's city, if you turn that on), and a list of earlier games and servers
  to join again, with pins, search and your most played games. Kept only on
  your computer; turn it off or clear it any time. If Roblox closes while
  you're in a game without leaving it first, Home says so and offers to
  rejoin. The tray menu lists your recent games too.
- **Recap**: your hours, top games and streak for the last 7 days, 30 days or
  the year, with a picture you can copy or save. Counted while NOCT is open and
  kept only on your computer.
- **Seasons and holidays**: the window follows the date with snow, petals,
  fireflies or leaves, plus bats for Halloween, string lights in Christmas week
  and fireworks on New Year's Eve. Each can be turned off.
- **A profile per game**: pick a profile for a game from Recent or Now playing,
  and NOCT launches that game with it while your active profile stays put.
- **Server picking**: join the lowest-ping server, or one in a region or city
  you choose, using RoValra's public server list and your measured ping.
- **Fast Flags** for all 18 allowlisted flags, explained in plain language,
  with risk, confidence in the described behavior, sources, and Roblox's
  published values. Conflicts (two graphics APIs at once, a texture level
  without its override) are caught and fixed in one click.
- **Verification** from Roblox's log after each launch: accepted, denied or
  not read, with the Roblox version it was checked on.
- **Profiles**: Competitive, Balanced, Quality, Potato and Custom, plus your
  own. Duplicate, rename, export, import (including old `ClientAppSettings.json`
  files, with ignored flags pointed out), reset and set a default.
- **Frame-rate limit** using Roblox's own setting: 30, 60, 75, 120, 144, 165,
  240, 360, 480, unlimited, custom, or your display's refresh rate.
- **Customize** Roblox's cursor (Shift Lock too, if you like) and emote wheel
  (built-in styles or your own image, generated at every size Roblox uses,
  with a highlight color), its font and death sound, its default sky
  (built-in skies, a 360° picture or six pictures), or any other file.
  Originals are backed up and put back, and a folder button shows the files in
  Roblox's folder. On a Mac, other tools' leftovers are put back to Roblox's
  own first. Games that bring their own fonts or sky keep them.
- **Shaders** (Windows): color grading laid over your game while you play,
  with eight looks including Night vision and sliders, and a hotkey to switch them while Roblox has
  the focus. Nothing is loaded into Roblox: NOCT grades a capture of Roblox's
  window, as screen recorders do.
- **Performance**: Roblox's and your PC's CPU, memory and GPU use, plus frame
  rate and frame timing from Direct3D present events where Windows allows it.
- **Discord Rich Presence**, built in and off until you turn it on: "Using
  NOCT", or the game you're in with your play time, and optional *Join
  server* and *Roblox profile* buttons.
- **Backups and recovery**, diagnostics you can paste into a bug report, a
  system tray icon, start with Windows, and signed updates.

<table>
  <tr>
    <td><img src="docs/screenshots/fast-flags.png" alt="Fast Flags page with a flag marked Accepted on Roblox 0.742"></td>
    <td><img src="docs/screenshots/profiles.png" alt="Profiles page with the five built-in profiles"></td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/recap.png" alt="Recap with hours played in 7 days, a bar for each day and the most played games"></td>
    <td><img src="docs/screenshots/recent.png" alt="Recent page with big pictures of the last games and a list of earlier servers"></td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/customize.png" alt="Customize page with the Scope reticle cursor and Dusk emote wheel"></td>
    <td><img src="docs/screenshots/performance.png" alt="Performance page with live Roblox CPU, memory and GPU use"></td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/sky.png" alt="Sky on the Customize page with the Sunset sky"></td>
    <td><img src="docs/screenshots/shaders.png" alt="Shaders on the Customize page with a live preview and sliders"></td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/settings.png" alt="Settings, with one section open at a time"></td>
    <td><img src="docs/screenshots/servers.png" alt="Server settings with the ping to every Roblox region"></td>
  </tr>
</table>

## Installation

1. Download the installer from **[xan.gripe/noct](https://xan.gripe/noct#download)**.
2. Run `NOCT_x.y.z_x64-setup.exe`. It installs for your Windows account
   only (no administrator rights) and adds Start menu and desktop shortcuts.
3. NOCT finds Roblox automatically. If Roblox isn't installed, install it
   from [roblox.com](https://www.roblox.com/download) and open it once.

Requirements: Windows 10 or 11 (64-bit) with Microsoft Edge WebView2, which
Windows 11 includes and the installer adds on Windows 10 if needed.

### macOS

1. Download `NOCT_x.y.z_universal.dmg`, open it and drag NOCT to
   Applications. It runs on macOS 11 or later, on Apple silicon and Intel.
2. Open NOCT. The first time, macOS says it can't check NOCT for
   malicious software (NOCT isn't notarized by Apple yet). Open **System
   Settings → Privacy & Security** (**System Preferences → Security &
   Privacy** on macOS 11 and 12) and choose **Open Anyway**.
3. NOCT finds `Roblox.app` in Applications. If macOS says it blocked NOCT
   from changing Roblox, turn NOCT on under **App Management** in Privacy &
   Security, so it can write Fast Flags into Roblox.app. macOS asks again
   after NOCT updates itself.

On macOS, NOCT lives in the menu bar while its window is closed. macOS
doesn't let other apps count Roblox's frames, read per-app GPU use, or
change Roblox's priority or processors, so those show a dash or "Set by
macOS". To undo NOCT's changes before removing it, use **Settings → Backups &
recovery** ("Remove flags" and "Undo all") and
"Restore original" on the Performance page; deleting NOCT.app on its own
leaves them in place until Roblox next updates.

**Portable:** extract the portable build anywhere. A file named `portable`
next to `NOCT.exe` keeps all settings in a `data` folder beside it.

**Uninstalling** from Windows' "Installed apps" removes the flags and
customizations NOCT applied to Roblox and restores its original frame-rate
setting. Tick "Delete the application data" to remove NOCT's settings too.

## Using NOCT

Pick a profile on **Home** and press **Launch Roblox**, or press **Play** on one
of your recent games. Paste a game link first to join that game. After Roblox
starts, the bar at the bottom shows what Roblox accepted.

The Microsoft Store edition of Roblox can't be used: its files are sealed, so
no launcher can start or tune it.

### Fast Flags

Flags live in profiles. Open **Fast Flags**, choose the profile to edit, and set
values with the controls next to each flag. Each flag shows:

- **Accepted / Denied**: what Roblox said at its last launch on your PC.
- **Allowlisted · not verified**: on Roblox's list, not yet confirmed on your PC.
- **Effect not documented**: the flag is allowed, but Roblox hasn't said what
  it does exactly. NOCT says so instead of guessing.

You can add any flag by name. Flags outside the allowlist are kept and shown,
but Roblox ignores them, and NOCT's check will say so.

### Profiles

| Profile | What it changes |
| --- | --- |
| Competitive | Uncapped frame rate, above-normal priority, no multisampling, no terrain grass, exclusive fullscreen on Alt+Enter |
| Balanced | Frame rate capped to your display; exclusive fullscreen on Alt+Enter |
| Quality | Full resolution on scaled displays, 4× multisampling, highest textures, capped to your display |
| Potato | Lowest graphics level and textures, no multisampling, no grass, gray sky, 60 FPS |
| Custom | Nothing until you change it |

Built-in profiles only use flags whose effect is consistent across independent
sources. NOCT doesn't claim any of them makes Roblox faster on your PC.

### Performance

NOCT samples only while its window is visible. It reads process numbers through Windows APIs (and on macOS, `libproc`)
that don't open a handle to Roblox, which matters because Roblox's anti-cheat
reacts to tools that do.

The frame-rate counter needs extra Windows permission: administrators and
members of the *Performance Log Users* group can read Direct3D present
events. NOCT explains how to enable it but never changes it for you.

### Discord Rich Presence

Settings → Discord → Rich Presence shows "Using NOCT" on your profile with a
*Get NOCT* button linking to xan.gripe/noct. Only NOCT's name, its
artwork and, unless you turn them off, whether Roblox is running and your
profile's name are shared. Discord hides the button on your own profile, so ask a friend to check.
If Discord is closed, NOCT waits quietly and connects when Discord opens.

## Code signing policy

See [docs/code-signing-policy.md](docs/code-signing-policy.md). Windows
releases are built by GitHub Actions from the tagged commit. Free code signing
provided by [SignPath.io](https://about.signpath.io), certificate by
[SignPath Foundation](https://signpath.org), once the application is approved;
until then, releases are unsigned.

## Privacy

- No telemetry, analytics, accounts or ads.
- NOCT never reads Roblox cookies, auth tickets, passwords or tokens.
- It contacts `clientsettingscdn.roblox.com` (Roblox's public version and flag
  values) and `xan.gripe` (update checks). Both requests are anonymous.
- For the games you play it asks Roblox's public game APIs for the name, icon and
  picture. Only the game's public ID is sent.
- On a Mac, when a customized Roblox file isn't Roblox's own, NOCT reads
  Roblox's own copy of that file from Roblox's public download
  (`setup.rbxcdn.com`), also anonymously.
- When you open the version picker, NOCT reads the list of past Roblox
  versions from a public GitHub project (`api.github.com` and
  `raw.githubusercontent.com`) and checks them on `setup.rbxcdn.com`. If you pick
  one, it's downloaded from `setup.rbxcdn.com`. All of this is anonymous.
- Discord Rich Presence talks to the Discord app on your computer, only when enabled.
- Logs and diagnostics remove your Windows or macOS user name and anything that
  looks like a secret before they're written.

## Security

NOCT doesn't inject into Roblox, doesn't keep handles to its process, and
doesn't touch its anti-cheat. It only removes or replaces Roblox files it wrote
itself, and backs up anything else first. Updates are signed and only install
after you confirm.

Found a vulnerability? Please report it privately; see [SECURITY.md](SECURITY.md).

## Development

```bash
npm ci
npm run app:dev        # Vite + Tauri with hot reload
npm run check && npm test
cd src-tauri && cargo test && cargo clippy --all-targets -- -D warnings
cargo run --example probe   # print what NOCT detects, change nothing
```

NOCT is built with [Tauri 2](https://tauri.app) (Rust) and
[Svelte 5](https://svelte.dev). See [CONTRIBUTING.md](CONTRIBUTING.md) for the
project layout, coding standards and how the Fast Flag catalog is maintained.

## Bug reports

Use the [issue templates](https://github.com/kelcum/noct/issues/new/choose).
Include diagnostics from Settings → Advanced → Copy diagnostics; they contain
no secrets and no Windows user name. Never post cookies, tokens or passwords.

## License and credits

NOCT is released under the [MIT License](LICENSE). The Geist typefaces are
licensed under the SIL Open Font License 1.1 (see
[third-party notices](THIRD-PARTY-NOTICES.md)).

Built with Tauri, Svelte, Lucide icons and Geist. Flag descriptions cite
Roblox's announcement and the public presets of Bloxstrap and Fishstrap; no
code from either project is included.

NOCT isn't affiliated with, endorsed by, or connected to Roblox Corporation.
Roblox is a trademark of Roblox Corporation.
