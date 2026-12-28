# Daruma

A little painted companion that stays above your windows while you work toward a goal.

**[Download Daruma](https://getdaruma.app/)** · [All releases](https://github.com/madebyramya/daruma/releases) · [Run from source](#running-from-source)

<p><img src="docs/setup.png" width="46%" alt="A vermilion Daruma with one painted eye for a portfolio goal"> &nbsp; <img src="docs/done.png" width="46%" alt="A completed jade Daruma with both eyes painted"></p>

Inspired by Japanese Daruma dolls, the app paints one eye when you set your intention and the other when you reach it. Each doll has its own brushwork and a little wobble when you move it. Everything runs locally, without an account.

[How Daruma moves](docs/engineering.md) · [Privacy](#privacy) · [License](#license)

## Downloads

[Mac with Apple silicon](https://github.com/madebyramya/daruma/releases/latest/download/Daruma-Mac-Apple-Silicon.dmg) · [Intel Mac](https://github.com/madebyramya/daruma/releases/latest/download/Daruma-Mac-Intel.dmg) · [Windows x64](https://github.com/madebyramya/daruma/releases/latest/download/Daruma-Windows-x64.zip) · [Linux x64](https://github.com/madebyramya/daruma/releases/latest/download/Daruma-Linux-x64.tar.gz)

**Windows and Linux are early builds.** On Windows, extract the full archive and open Daruma.exe. The executable is unsigned. On Linux, extract the archive and run `./Daruma` inside the folder. X11 is recommended for window positioning.

### Mac

Both Mac disk images are signed with Developer ID and notarized by Apple. In **Apple menu → About This Mac**, choose the Apple silicon download if you see an Apple M-series chip, or the Intel download if you see an Intel processor.

Quit any running copy of Daruma from the menu bar. Open the DMG, drag Daruma into Applications, then launch it from Applications. Your existing goals will carry over.

## Using Daruma

1. Type your goal and pause for a second to see the first eye painted. Pick a color and select **Place on desktop**. If you submit first, Daruma paints the eye before placing the doll.
2. Drag the doll to move it. Hover to see the goal. Click to view your intention or open **Settings**. Click **×** or press Escape to close the panel. Closing an unfinished setup discards the draft.
3. Choose **I reached my goal**. The brush paints the second eye automatically. Choose **Save keepsake** for a PNG with your goal and completion date.
4. **Burn Daruma** immediately clears the selected goal and plays its farewell where the doll sits. There is no second confirmation. Fragments glow as they land, cool into ash and drift away. Other dolls stay on screen. On Mac and Windows, the icon stays in the menu bar or system tray after the last doll is gone. Choose **Create a Daruma** to start again or **Quit Daruma** to exit.

[Mac test walkthrough](docs/test-on-mac.md)

### More than one intention

Open **Settings**, right-click a doll or use the menu bar and select **Create another Daruma**. Each has its own goal, appearance, position, size and sleep timer. Drop one near another and they will glance at each other. Use the menu bar to find individual goals, hide all or show all.

### Desktop controls

- **Size** offers four sizes and remembers the selection for this doll.
- **Snooze for** hides the doll and goal for 15 minutes, 30 minutes, one hour or two hours. Select **Wake now** to end sleep early. For a presentation of unknown length, choose **Hide Daruma** instead.
- **Open at login** is optional in the packaged macOS and Windows builds. It starts the app when you sign in.
- The painted eye follows your pointer while it is nearby and eases back to center when you move away. Daruma does not save pointer movements.
- Each goal gets its own brushwork, gaze and gold details. Colors have no assigned meanings.

Daruma follows your system's reduced motion preference.

## Privacy

Daruma works offline. There is no account, analytics or cloud sync. Goal text can appear on hover, in menus and in exported keepsakes. Hide the doll before sharing your screen and keep the tray menu closed if a goal is private.

The goal, color, design seed, timestamps, size, completion and position live in separate local plain-text files named `goal.json` or `goal-<id>.json` in Electron's user data folder. On macOS, look in `~/Library/Application Support/Daruma/`. Quitting preserves the goal. A burn removes the selected file. There is no in-app goal history. Exported keepsakes remain where you saved them.

## Running from source

Use Node.js 24 and npm. From the project folder run

```sh
npm ci
npm start
```

- `npm test` checks the goal lifecycle, display bounds and pigments.
- `npm run check:app` tests the regular desktop flow with isolated goals. It writes screenshots to a temporary directory.
- `npm run build` packages the current platform and architecture under `dist/`. The initial build downloads Electron. On macOS install Apple's Command Line Tools for local signing.

## Sharing builds

The manual **Build desktop downloads** GitHub Actions workflow creates downloadable artifacts for macOS, Windows and Linux. It does not publish releases. Test each artifact on its target platform before distributing. Keep Electron's license files with the app. Windows and Linux are unverified. Window stacking, tray availability and positioning depend on the desktop environment, especially under Wayland.

## Inside the animation

The doll leans into a drag and rocks back when you let go. During the farewell, each ember starts at a point on the painted shell and falls only when the burn reaches it.

[Read the engineering notes](docs/engineering.md) for the pigment mask, the spring behind the wobble and the way falling fragments build a bed of ash.

## License

[MIT](LICENSE) · [Artwork credits and third-party notices](NOTICE.md)
