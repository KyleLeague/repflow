# REPFLOW

<img src="public/repflow-192.png" width="80" align="right" alt="Red R and barbell">

A mobile-first strength training journal built with React, TypeScript and Vite. Switch between **简体中文**, **English** and **日本語** during a workout without losing your place.

![REPFLOW dumbbell](public/hero.webp)

## Quick start

Use Node.js 24 and npm. From the project directory run

```sh
npm ci
npm run dev
```

Open the local URL printed by Vite. No account or API key is required.

| Command | Purpose |
| --- | --- |
| `npm test` | Test plans, conversions, set totals, storage and database isolation |
| `npm run build` | Type-check and produce the static site in `dist/` |
| `npm run preview` | Serve a production build locally |

For static hosting, serve the contents of `dist/` over HTTPS. The production build uses relative paths so it also works in a project subdirectory.

## Log a session

1. Select a workout. The editable starter plan has Pull on Friday, Legs and Core on Saturday, and Push on Sunday.
2. Tap an exercise to change its name, order, sets and reps. Tap its weight to adjust the load. Switch between kg and lb at any time.
3. Start the workout, log each set and check the sets you complete. Use the rest timer between sets.
4. Finish and save. Only checked sets appear in history. Correct entries or export a JSON backup from History.

## Data and privacy

The default build stores the journal in browser local storage for the current origin. Anyone sharing the browser profile can see it. Clearing site data removes saved workouts. Export a backup before switching browsers or devices. The app currently exports JSON without an import screen. Load values in JSON use pounds even when the display uses kilograms.

The optional [database adapter](adapters/) is provided for developers who want to add their own authenticated server. The static build makes no calls to a hosted journal. No personal workout history, accounts, or deployment credentials are included.

## 中文说明

REPFLOW 是一个支持中、英、日三语的健身日志。安装 Node.js 24 后，在项目目录执行 `npm ci` 和 `npm run dev`，打开终端显示的网址即可使用。可编辑训练日、动作和重量，也可逐组记录、计时和查看历史。默认数据只保存在当前浏览器，清理浏览器数据前请导出备份。

## 日本語

Node.js 24 をインストールし、プロジェクト内で `npm ci`、`npm run dev` の順に実行します。表示された URL を開いてください。曜日や種目を変更し、各セットの重量と回数を記録できます。記録は使用中のブラウザに保存されます。サイトデータを消去する前に履歴をエクスポートしてください。

## License

[MIT](LICENSE). The exercise illustrations and header image were created with generative AI. The illustrations identify exercises and are not form instructions. Third-party dependencies retain their own licenses.
