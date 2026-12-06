import { chromium } from 'playwright-core';
import path from 'path';

const artifactDir = 'C:/Users/memor/.gemini/antigravity/brain/86ac5895-37da-4caa-b4d7-b9c5ea015251';
const edgePath = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';

async function capture() {
    console.log('Launching browser...');
    const browser = await chromium.launch({
        executablePath: edgePath,
        headless: true,
        args: ['--use-gl=angle', '--use-angle=d3d11']
    });

    const page = await browser.newPage({
        viewport: { width: 1280, height: 720 },
        deviceScaleFactor: 1
    });

    try {
        console.log('Navigating to http://localhost:5173/ ...');
        await page.goto('http://localhost:5173/', { waitUntil: 'networkidle' });
        await page.waitForTimeout(1000);

        // 1. スタート画面のスクリーンショット
        const startScreenshotPath = path.join(artifactDir, 'start_modal_screen.png');
        await page.screenshot({ path: startScreenshotPath });
        console.log(`Saved start modal screenshot: ${startScreenshotPath}`);

        // 2. 「🚀 ゲーム開始！」ボタンをクリックしてバトル開始
        console.log('Clicking start button...');
        await page.click('#panelStartBtn');
        await page.waitForTimeout(3000); // 3秒間プレイ（弾の発射やルーレットなど）

        // 3. 100vhフィットしたメインバトル画面のスクリーンショット
        const battleScreenshotPath = path.join(artifactDir, 'battle_100vh_screen.png');
        await page.screenshot({ path: battleScreenshotPath });
        console.log(`Saved 100vh battle screenshot: ${battleScreenshotPath}`);

        // 4. テスト画面
        console.log('Navigating to test.html...');
        await page.goto('http://localhost:5173/test.html', { waitUntil: 'networkidle' });
        await page.waitForTimeout(1500);
        const testScreenshotPath = path.join(artifactDir, 'test_screen.png');
        await page.screenshot({ path: testScreenshotPath });
        console.log(`Saved test screenshot: ${testScreenshotPath}`);

    } catch (err) {
        console.error('Error capturing screenshots:', err);
    } finally {
        await browser.close();
    }
}

capture();
