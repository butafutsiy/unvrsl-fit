# Telegram Mini App setup (v665)

Use the existing HTTPS site, not a second application.
1. Open @BotFather in Telegram and create/select a bot.
2. Bot Settings → Configure Mini App / Main Mini App. Use https://butafutsiy.github.io/unvrsl-fit/?telegram=1 as the app URL.
3. Configure the menu button with /setmenubutton and the same URL.
4. Launch from the bot profile or the generated t.me link and test on iOS, Android and desktop.

Telegram's official SDK is loaded only for a Telegram launch; the ordinary website and PWA retain their current startup. The bridge expands the view, adapts Telegram chrome to the app theme and respects reported safe-area insets. It does not use initDataUnsafe or Telegram user IDs for authentication. Existing account login is unchanged. Telegram's WebView may have different local storage from Safari; cloud-synced account records should be used and verified before relying on continuity. Unsynced local data will not automatically transfer. For automatic Telegram sign-in, a dedicated backend must validate signed initData, check auth_date and securely link the verified Telegram identity to an existing account; never put the bot token in GitHub or browser JS. No bot has been registered by this commit.
