# Desktop and mobile apps

AthenePro uses Tauri to package the same interface as the website.
Complete the [project setup](../README.md#run-the-web-app-locally) and install
the [prerequisites for your operating system](https://v2.tauri.app/start/prerequisites/).

Run commands from the repository root. Each development command starts the
frontend automatically.

| Target                         | Develop               | Build a test package          |
| ------------------------------ | --------------------- | ----------------------------- |
| Current desktop OS             | `npm run desktop:dev` | `npm run desktop:build`       |
| Android                        | `npm run android:dev` | `npm run android:build`       |
| iOS simulator on Apple Silicon | `npm run ios:dev`     | `npm run build:ios:simulator` |

Android requires Java, the Android SDK and NDK. iOS requires macOS and Xcode.
Use the existing projects in [gen/](gen/). Running initialization again can
overwrite native changes.

For another architecture, run `npm run native -- list`, then
`npm run native -- doctor <target>`. Builds default to debug mode.
See [packaging commands](../.agents/commands.md#native-testing-builds) for
device builds and [signing requirements](../.env.example) before a release.
