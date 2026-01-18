import {chromium} from 'playwright';

async function scrapeAndClick() {
    console.log('Launching browser...');
    const browser = await chromium.launch({ headless: false });
    const context = await browser.newContext();
    const page = await context.newPage();

    try {
        const websiteUrl = 'https://dpm.lol/leaderboards/ef5d4423-d440-423a-b043-d54d17cf1aa4';
        console.log(`Navigating to ${websiteUrl}...`);
        await page.goto(websiteUrl, { waitUntil: 'domcontentloaded' });

        try {
            await page.locator('#disagree-btn').click({ timeout: 5000 });
            console.log('Clicked the "disagree" button on the cookie banner.');
        } catch (error) {
            console.log('Cookie banner not found or already dismissed.');
        }

        const selector = 'a.flex.items-center.hover\\:opacity-70.duration-200';
        const elements = page.locator(selector);
        const count = await elements.count();

        if (count > 0) {
            console.log(`Found ${count} elements. Extracting href attributes...`);
            const hrefs = [];
            for (let i = 0; i < count; i++) {
                const element = elements.nth(i);
                const href = await element.getAttribute('href');
                if (href) {
                    hrefs.push(href);
                }
            }

            console.log('--- Extracted Hrefs ---');
            console.log(hrefs);
            console.log('-----------------------');

            console.log('Starting to process each link...');
            for (const href of hrefs) {
                const fullUrl = new URL(href, websiteUrl).href;
                const newPage = await context.newPage();
                try {
                    console.log(`Navigating to new tab: ${fullUrl}`);
                    await newPage.goto(fullUrl, { waitUntil: 'domcontentloaded' });
                    await page.waitForTimeout(2000);

                    const button = newPage.getByText('Update now', { exact: true });

                    console.log('Waiting for the "Update Now" button...');
                    await button.waitFor({ state: 'visible', timeout: 10000 });

                    console.log('Button is visible, clicking it...');
                    await button.click();

                    console.log('Successfully clicked the "Update Now" button.');
                    await newPage.waitForTimeout(3000);

                } catch (tabError) {
                    if (tabError.name === 'TimeoutError') {
                        console.log(`"Update Now" button was not visible on ${fullUrl} within the time limit.`);
                    } else {
                        console.error(`An error occurred on tab ${fullUrl}:`, tabError);
                    }
                } finally {
                    await newPage.close();
                }
            }

        } else {
            console.log('Could not find any visible anchor tags with the specified classes.');
        }

        console.log('All links processed. Closing browser in 5 seconds...');
        await page.waitForTimeout(5000);

    } catch (error) {
        console.error('An error occurred in the main script:', error);
    } finally {
        console.log('Closing browser.');
        await browser.close();
        const time = new Date();
        time.setMinutes(time.getMinutes() + 15);
        console.log('Next refresh at: ', time.toLocaleTimeString());
    }
}

// Run the function immediately
scrapeAndClick();

// And then run it again every 15 minutes
const fifteenMinutesInMs = 15 * 60 * 1000;
setInterval(scrapeAndClick, fifteenMinutesInMs);

console.log(`Script is running. Next run scheduled in 15 minutes.`);