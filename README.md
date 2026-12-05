# S-DART

A circular engineering prototype for Hack The Ridge in Oakville, Ontario.

## Run locally

Use Node.js 22 or newer.

```sh
npm ci
npm run dev
```

Open http://localhost:3000. Start a mission, sketch or import a material photo in the workbench, add design notes and an assembly blueprint, then submit with a display name. Drawings, drafts, profiles, and submissions persist in the current browser. Scores use word overlap within each mission and self-reported criteria weighted 40/25/20/15.

## Optional integrations

Copy `.env.example` to `.env.local` and set `OPENAI_API_KEY` only if you want optional AI design review, idea generation, or blueprint drafting. These optional actions send the supplied notes or canvas image to the configured OpenAI model. The common-object photo scan runs locally in the browser with bundled TensorFlow.js weights and does not need an API key. It may miss objects and does not identify materials reliably; verify its guesses. Add a tldraw license key for licensed deployments. Voice features use the browser's speech services.

For the Experimental Lab, flash `firmware/esp32/esp32.ino` with Arduino IDE on an ESP32 that supports analog input on GPIO 34. Connect a compatible analog sensor and use a browser with Web Serial over HTTPS or localhost. The lab expects one numeric reading per line at 115200 baud. It displays raw counts. Manual entry works without an ESP32.

The Community tab supports shared accounts and public idea submissions through the configured Supabase project. Semantic rarity uses a browser-loaded GTE-small text embedding and Postgres vector similarity; first use downloads model weights from Hugging Face, and no OpenAI key is needed for that comparison. Public submissions include display name, title, prompt, description, intent, and build status. The local mission leaderboard remains browser-specific. Neither scoring path certifies physical safety.

## Sign in and send a photo from your phone

Accounts, sessions, and the latest 40 uploads per account persist in the local SQLite database. Use Node.js 22.13 or later. Create an account on the desktop, open Design Lab, and sign in with the same username on the phone capture page. Take a photo or choose one. The desktop inbox refreshes every few seconds. Use **Add to canvas** to place it in the active mission.

To use two devices, put them on the same trusted network. Set `SDART_CAPTURE_URL` in `.env.local` to `http://<computer-LAN-address>:3100/capture` and start the server with `npm run build` followed by `npm run start -- --hostname 0.0.0.0 --port 3100`. A local HTTP connection is suitable for demo accounts on a trusted network. Use HTTPS before exposing this service to public networks. Keep the SQLite data directory on persistent storage and back it up if needed.

The photo inbox syncs across signed-in devices. Canvases, draft notes, and leaderboard entries are still saved in the current browser. **Explore a niche idea** uses the supplied material photo or notes with a configured AI key. Without a key it offers a mission-specific design exercise.

## Use the ESP32 as the Wi-Fi network

Flash `firmware/esp32/esp32.ino` with the Arduino ESP32 core. The classic ELEGOO ESP32 normally uses **ESP32 Dev Module** as the board. The firmware creates the password-protected `S-DART-Lab` network (password `SDartLab-2026`), with the ESP32 at `192.168.4.1`. It also keeps publishing GPIO 34 readings over USB serial.

1. Keep the laptop's S-DART server listening on port 3100 and connect both devices to `S-DART-Lab`. It is a local-only Wi-Fi network, so the phone may ask whether to stay connected without internet.
2. Open [the desktop app](http://localhost:3100), then Design Lab. Its phone inbox shows the laptop's actual address on the ESP32 subnet. Open that capture URL on the phone. Use the same account on both devices.
3. Take a photo on the phone. It appears in the desktop inbox, where **Add to canvas** opens it in the active mission.

If UFW blocks inbound connections on the laptop, use a rule scoped to the ESP32 subnet and S-DART port, for example `sudo ufw allow in on wlp0s20f3 from 192.168.4.0/24 to any port 3100 proto tcp` on this computer. Only the laptop hosts S-DART. The ESP32's gateway address does not serve the website. AI requests need internet on the laptop, through a separate connection if the ESP32 is its Wi-Fi network. The offline niche prompts work on the local network.

### Shared ESP32 welcome portal

With the portal firmware flashed, join `S-DART-Lab` on both devices. Keep the laptop server running. The laptop detects its ESP32-subnet address and announces itself to the ESP32 every few seconds. If the Wi-Fi welcome screen does not appear, open `http://192.168.4.1` manually. Select **Open shared lab** on each device. If camera access is limited in a Wi-Fi sign-in window, open the gateway in the regular browser and select the same link there.

The shared lab is an opt-in workspace for people on this demo network. It uses a separate photo inbox from personal accounts. Both devices open the same Design Lab and can take or open photos there. Local canvases and other browser-local data are still per device.

### Upload from a phone without opening the lab

On the laptop, open **Photo Drop** beside the camera controls at the top of the shared ESP32 lab. For a personal account, open it in the Design Lab photo inbox. Scan the QR code using the phone’s Camera app, or enter the displayed address in its regular browser. This creates an upload-only link valid for 15 minutes and up to 12 photos. Creating a fresh link closes the previous link for that inbox.

The phone can use the system camera picker or choose an existing photo and submit it through a plain HTML form. The phone needs access to the same S-DART server on port 3100. The drop link grants no access to inbox contents.
