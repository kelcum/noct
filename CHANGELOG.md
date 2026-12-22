# Changelog

All notable changes to NOCT are documented here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and NOCT uses
[semantic versioning](https://semver.org).

## [0.5.0] - 2026-12-22

### Added

- Recap, on the Recent page: your hours, top games and streak for the last 7 days, 30 days or the year, with a picture to copy or save. Time is counted while NOCT is open and stays on your computer.
- Holiday events: bats and pumpkins for Halloween, string lights in Christmas week and fireworks on New Year's Eve and New Year's Day. Turn them off in Settings.

### Changed

- A new look. Your games open up as big pictures you can flip through on Home and Recent, with play, rejoin and copy link on each one. The pictures come from Roblox's public game thumbnails.
- Customize shows one thing at a time with a large live preview, and Settings opens one section at a time.
- Pages moved from the side to the top. Profiles, Fast Flags, Performance and About are under More, and every shortcut still works.
- A status bar on every page shows Roblox, live performance numbers and the last flag check.
- Clearing your history also clears your play time.
- A background picture you add starts darker, so text stays readable. You can still change it in Customize.

### Fixed

- Two quick flag changes no longer undo each other, and a value you're typing isn't replaced by a save.
- When a change can't be saved, NOCT says so and every control goes back to what is stored.
- Pasted flags are checked before they're saved, and your text stays in the box if one is wrong.
- Fast Flags says which flags Roblox didn't read at the last launch.
- A launch that fails while you're on another page shows a message.
- Holding an arrow key on a slider no longer skips back.
- The season's background comes back after you switch themes or seasons and return.
- You can record a shader hotkey that NOCT also uses as a shortcut, such as Ctrl+4.
- Settings lists every backup, not only the newest 12.
- The Performance chart leaves a gap where nothing was measured.
- Settings and Customize fit the smallest window at every interface size.
- The recent log in Settings shows even when two lines are the same.
- The privacy page names the folders NOCT really uses.

## [0.4.1] - 2026-12-20

### Added

- Seasonal themes: snow in winter, petals in spring, fireflies in summer and falling leaves in autumn, with a matching accent colour. Auto follows your computer's date.
- Choose Season and Scenery in Settings. Woodland adds a misty mountain and forest skyline. Seasons are off in the light theme and with a custom background they show only the falling effects.

## [0.4.0] - 2026-12-19

### Changed

- Vesper is now NOCT. Your settings, profiles, backups and customizations stay in place.
- The new lens mark, green palette and startup sequence carry through to the installer and tray.
- The tray icon lights up while Roblox runs and shows a dot when an update is available.

### Added

- An iris closes when the launcher hides or minimizes after a successful launch. Reduced motion skips it.
- Try Night vision in Shaders on Windows, or choose one of three reticle cursors in Customize.

### Fixed

- Menus in Recent and Profiles now open above the next row.


## [0.3.9] - 2026-12-13

### Changed

- A refreshed icon: the planet's horizon is thicker and brighter and the moon
  is bigger, so it stays readable at taskbar and tray size, and the planet is
  no longer a flat black block. The wordmark sits closer to its mark.
- Calmer pages: each page has a plain title instead of a label and a slogan,
  and the primary button is a solid color without the glow.
- Rows of small icon buttons are now labeled. Recent games, Profiles, Fast
  Flags and the Roblox card on Home keep their main action as a labeled button
  and put the rest in a "⋯" menu that works with the keyboard.
- The default profile is marked with a "Default" badge instead of a star.
- Home: the game you're playing sits inside the launch card instead of a card
  in a card, and the profile column shows what the profile does.
- Fast Flags: categories with no allowlisted flags are hidden.
- Customize: tiles fill even rows, every color grading slider shows a unit and
  a sign, and upload tiles have short labels that fit.
- Performance: charts have guide lines and show their lowest and highest value
  over the last two minutes.
- Settings: "Start hidden" is grayed out while Vesper doesn't start at sign-in.
- The sidebar status is easier to read.
- American spelling throughout ("color", "behavior", "customize").
- Website: a plainer hero, honest feature stats, no gradient text, more
  readable small text, and on a phone it explains that Vesper is for Windows
  and Mac instead of offering downloads.
- The Fast Flag catalog was checked against Roblox's allowlist on
  2026-12-13; it is unchanged.

### Security

- Updated dependencies, including serde_json, rustls, rustls-webpki, cookie
  and url, which had published advisories. `cargo audit` and `npm audit` are
  clean.

## [0.3.8] - 2026-11-14

### Fixed

- When Roblox updated itself during a launch and then kept running in the same
  process, as newer Roblox versions do, Vesper kept showing "Roblox is
  updating" and reported after five minutes that Roblox didn't open, even
  though you were already in a game. It now notices Roblox has finished.

## [0.3.7] - 2026-11-13

### Fixed

- macOS: a Roblox left open in the Dock with no window no longer blocks
  launching with "Roblox is already open". Vesper now checks for a window the
  same way it does on Windows, and quits an idle Roblox before launching so
  your flags apply. The message, when it does appear, explains Command-Q.

## [0.3.6] - 2026-11-10

### Added

- Recent games: pin a game to the top, search the list, and a Most played
  card with your total time per game.
- A profile for each game: pick one from Recent or Now playing and Vesper
  launches that game with it, leaving your active profile alone.
- When Roblox closes while you're in a game without leaving it first, Home says
  so and offers to rejoin the server.
- The tray menu lists your recent games, so you can jump back in from there.
- A hotkey for shaders, set in Customize, that works while Roblox has the focus.
- The Roblox version picker on macOS. It downloads Roblox's Mac app from Roblox
  and checks Apple's signature on it. Not yet tried on a real Mac.
- Vesper remembers its window size and position.
- A code signing policy, in preparation for signed Windows releases through
  SignPath Foundation.

### Changed

- Roblox now starts a helper in the tray at login. Vesper no longer treats it
  as Roblox running: Home keeps its Launch button, Discord doesn't say
  "Playing Roblox", and launching from Vesper ends the idle helper first so
  your flags apply to a fresh Roblox.
- Uninstalling removes any older Roblox versions Vesper kept, without needing
  "Delete the application data".
- Updated dependencies: Tauri plugins, tokio, serde_json, Lucide icons and
  svelte-check.

### Fixed

- SECURITY.md named 0.1.x as the supported version.

## [0.3.5] - 2026-11-05

### Added

- Older Roblox versions on Windows: a button on Home's Roblox card lists versions
  from one to several releases back. The one you pick is downloaded from Roblox,
  checked against Roblox's own checksums, kept in Vesper's folder and launched
  from Vesper, without changing your normal Roblox install. Going back to latest
  takes one click and removes the older copy. Roblox only lets recent versions
  join games. When it refuses one (error 280) or one opens to a blank window,
  Home says so, and the picker marks refused versions and older ones as too old.

## [0.3.4] - 2026-10-18

### Added

- A folder button on each Customize card shows that customisation's files in
  Roblox's folder, in Finder or File Explorer.

### Changed

- Restart and rejoin force-quits Roblox instead of asking it to close, so
  Roblox can't hang or ask “Leave game?” on the way out.
- While a customisation is on, its files are Vesper's: if another program
  changes one, Vesper writes it again instead of leaving it alone.
- macOS: before applying customisations, Vesper puts back Roblox's own copy
  of anything another tool or an older customisation left in Roblox's cursor,
  emote wheel, font, death sound and sky files. It checks each file against
  Roblox.app's code signature and, when one isn't Roblox's, reads just that
  file from Roblox's own download.

### Fixed

- macOS: Now playing and Discord show the game's name and icon. Roblox's Mac
  log doesn't always say which game a place belongs to, so Vesper looks it up.
- Changing the cursor changes the Shift Lock cursor too. Turn off “Use it for
  Shift Lock too” to keep Roblox's crosshair.
- Home: the Now playing card no longer touches the server picker, and its
  buttons stay on one line, or move under the game when there isn't room. Its
  Rejoin button is gone from Home, where Restart and rejoin does the same.

## [0.3.3] - 2026-10-17

### Changed

- Shaders come already compiled with Vesper, so it no longer loads
  Microsoft's shader compiler while it runs.
- Customize and the website explain what to do if Windows Security wrongly
  removes Vesper when shaders run, with a link to report the mistake to
  Microsoft.

## [0.3.2] - 2026-10-17

### Removed

- The Avatar page. It didn't work reliably, so it's gone rather than half
  working. When 0.3.2 starts, it deletes the browser data that page kept on
  your computer, including the Roblox sign-in made there. To end that session
  on Roblox's side too, use “Log out of all other sessions” in Roblox's
  security settings.

## [0.3.1] - 2026-10-17

### Added

- “Hide completely” in Settings → After launching Roblox: Vesper leaves the
  taskbar and the tray while Roblox runs. It comes back when Roblox closes,
  or when you open Vesper again.

### Changed

- Shaders run only while you're in a game, not on Roblox's home screen and
  menus, and stay on when you click another window. Windows you put in front
  of Roblox stay in front of it.
- Customize explains where a custom font and sky show: Roblox's menus and the
  games that use Roblox's built-in fonts and default sky. Games that bring
  their own fonts or sky keep them.
- Discord: if you turned Rich Presence on before 0.3, it doesn't start
  showing the game you're playing until you switch that on.

### Fixed

- Avatar: Roblox's page could stay on top of Vesper's avatar tools (and other
  pages) after leaving Roblox's editor, and could show up blank.
- Avatar: the Outfits tab kept reloading when you had no saved outfits, items
  you own more than once appeared twice in Inventory, and signing in could
  queue up repeated checks.
- Recent games: servers from before Vesper opened were recorded as played
  until Vesper started, and rejoining a server kept its old start time, which
  could also mix up the days.
- Restarting Roblox could miss that it had closed, so the old game stayed
  shown during the relaunch.
- Shaders: the status could read “off” after going straight to another game,
  and the grade didn't show over a Roblox window set to always on top.
- Server picking could mix up two cities with the same name in different
  countries.
- A sky that couldn't be encoded completely could leave one side of the
  previous sky in place; now nothing changes and Vesper says so.
- Ending a Roblox that didn't close only tried until the first failure, and
  could also end a Roblox that started meanwhile.

## [0.3.0] - 2026-10-17

### Added

- Now playing: Home shows the game you're in (name, creator, icon, how long
  you've played and, if you turn it on, which city the server is in), with
  buttons to copy a link that joins your exact server, open the game's page,
  or rejoin. Vesper reads this from Roblox's own log, so it works however the
  game was started.
- Recent games: a new page lists the games and servers you've played, with
  the server's city, how long you played, and buttons to join the same server
  again, play the game, or copy the link. It's kept only on your computer;
  turn it off or clear it any time.
- Server picking: games you join from Vesper can go to the lowest-ping
  server, or to a region you choose (NA East, Europe West, Asia and more, or a
  single city). Settings → Servers measures your ping to every Roblox region.
  Server locations come from RoValra's public database; only the game's place
  ID is sent. If a region has no open server, Vesper says so and picks the
  lowest-ping one.
- Discord: new options to show the game you're playing with its icon and your
  play time, a “Join server” button that opens Roblox in your server (public
  servers only), and a “Roblox profile” button.
- Avatar (Windows): change your avatar inside Vesper. Wear and take off
  accessories, wear anything you own by its ID (Vesper adds no limits of its
  own; Roblox's rules decide), browse your inventory, change body colours,
  scale and R6/R15, and switch outfits. Roblox's own editor is a click away.
  You sign in on Roblox's real login page; Vesper never reads your password
  or session.
- Shaders (Windows): colour grading for everything you see in Roblox, with
  seven looks (Vivid, Cinematic, Crisp, Golden hour, Moonlight, Soft glow,
  Noir) and sliders for brightness, contrast, saturation, warmth, sharpening,
  glow, film tone and vignette. Nothing is loaded into Roblox: Vesper grades a
  capture of Roblox's window, as screen recorders do, and lays it over the
  game, so it's safe with Roblox's anti-cheat. It costs about one frame of
  delay. Switch it from the tray too.
- Custom skies: five built-in skies (Midnight, Sunset, Dawn, Overcast, Void),
  or your own 360° panorama or six pictures, in every game that doesn't set
  its own sky.

### Fixed

- Launching while Roblox is open did nothing, because Roblox only runs once.
  The button now says “Restart and rejoin”: Vesper closes Roblox (asking
  first, ending it only if it doesn't respond), applies your profile and
  customisations, and joins the same server again. The tray has it too.

## [0.2.0] - 2026-10-13

### Added

- macOS support. Vesper runs on macOS 11 or later (Apple silicon and
  Intel): it finds Roblox.app, launches Roblox and games, applies Fast Flags,
  customisations and the frame-rate limit, checks Roblox's log, re-applies
  everything after Roblox updates itself, shows live CPU and memory use, and
  keeps Discord Rich Presence. It uses macOS's own window buttons and lives in
  the menu bar when its window is closed. macOS doesn't let other apps count
  Roblox's frames, read per-app GPU use or change Roblox's priority, so Vesper
  says so instead of showing a number.

### Fixed

- Launching Roblox no longer takes Vesper off the taskbar when "Minimize to
  tray" is on. "Minimize to the taskbar" now always means the taskbar; only
  "Hide in the tray" leaves it.
- The frame-rate limit card no longer cuts off its warning about a read-only
  Roblox settings file; it explains the lock on its own line. "Restore
  original" explains a locked file instead of failing with a generic error.
- "Remove flags" (Settings → Backups & recovery) found nothing to remove on
  case-sensitive drives.

## [0.1.2] - 2026-10-11

### Fixed

- Custom fonts: Roblox's font lists are now changed the way Bloxstrap and
  Fishstrap change them, swapping only the font file and keeping the rest of
  each list exactly as Roblox wrote it.
- When Roblox updates itself while Vesper is open, customisations are applied
  again once the update has finished unpacking, so new textures and fonts
  aren't missed.
- The section list in Settings follows the section you scroll to.

### Changed

- The Font card shows the font's own name and a line of text in it, and has
  a "Find free fonts" button. Web fonts (.woff) get a clear explanation.
- Fast Flags dropdowns match the rest of the app, and the emote wheel hint
  matches what's chosen.

## [0.1.1] - 2026-10-11

### Added

- "When Roblox closes" (Settings → General): if Vesper minimized or hid
  itself to make room for Roblox, it comes back on screen once the game
  closes. It can also stay where it is, or quit.
- The tray menu and tooltip show whether Roblox is running and which
  profile is active.
- A "New profile" tile at the end of the profiles grid.

### Changed

- The About page links to the website and the contact page; problem
  messages point there too.

## [0.1.0] - 2026-10-11

First release.

### Added

- Roblox detection: the registered install, older version folders, all-users
  installs, Fishstrap and Bloxstrap copies, a chosen folder, and the Microsoft
  Store edition (reported as unsupported). Versions are read from the
  executable, including Roblox's 7-digit build numbers.
- Launching the Roblox app or a game from a place ID, game link, private
  server link or `roblox://` link. Input is validated and the launch link is
  rebuilt from checked parts. Share links open in the browser.
- Launch handling for Roblox updating itself first, closing straight away, or
  not starting, each with an explanation and next steps.
- A Fast Flag catalog of the 18 flags on Roblox's allowlist, with sources,
  risk, confidence in the described behaviour, and Roblox's published values
  where Roblox publishes them.
- Verification: after each launch Vesper reads Roblox's own log and shows which
  flags Roblox accepted, denied or didn't read.
- Profiles: Competitive, Balanced, Quality, Potato and Custom, plus your own;
  duplicate, rename, delete, import, export, reset and set default.
- Frame-rate limit through Roblox's own setting (30–480, unlimited, custom or
  match the display), restored to the original on request or uninstall.
- Process priority and optional processor affinity per profile.
- Customisation: cursor and emote wheel (built-in styles or your own image,
  generated at every size Roblox uses, with a highlight colour), font, death
  sound and a custom files folder. Originals are backed up and restored.
  Your own picture becomes a round emote wheel with Roblox-style slots,
  adjustable darkening and optional dividers; cursor styles can be resized
  and recoloured. Both are previewed on a Roblox-style baseplate. A custom
  font set in Fishstrap or Bloxstrap can be brought over in one click (or
  with `Vesper.exe --import-font Fishstrap`).
- Keeping flags and customisations applied when Roblox updates itself.
- Performance page: system and Roblox CPU, memory and GPU, and frame rate and
  frame timing from Direct3D present events when Windows permits.
- Discord Rich Presence with a "Get Vesper" button, built in, with its own
  artwork and a status badge that follows the "show whether Roblox is
  running" setting.
- Backups with history, import and export; recovery tools for flags,
  customisations, the frame-rate setting and Vesper's own settings.
- Diagnostics and structured logs with secrets and user names removed.
- System tray, start with Windows, close-to-tray, first-run setup.
- Signed updates from xan.gripe/vesper, installed only when you confirm.
- Windows installer with Start menu and desktop shortcuts and a clean
  uninstall that reverts Vesper's changes to Roblox.

### Security

- Vesper never reads Roblox cookies or tokens, never injects into Roblox, and
  never holds a handle to the Roblox process.

[Unreleased]: https://github.com/kelcum/vesper/compare/v0.1.0...HEAD
[0.1.0]: https://github.com/kelcum/vesper/releases/tag/v0.1.0
