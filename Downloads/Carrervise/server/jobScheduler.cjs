const { scrapeGreenhouse } = require('./scrapers/greenhouse.cjs');
const { scrapeLever } = require('./scrapers/lever.cjs');
const { scrapeRSS } = require('./scrapers/rss.cjs');
const { saveJobs, getJobCount } = require('./jobDatabase.cjs');

let isRunning = false;
let lastRun = null;

async function runScraper(keyword = '') {
  if (isRunning) {
    console.log('Scraper already running, skipping...');
    return;
  }

  isRunning = true;
  console.log(`Starting job scraper at ${new Date().toISOString()}`);

  try {
    const [greenhouse, lever, rss] = await Promise.allSettled([
      scrapeGreenhouse(),
      scrapeLever(),
      scrapeRSS(keyword),
    ]);

    const allJobs = [
      ...(greenhouse.status === 'fulfilled' ? greenhouse.value : []),
      ...(lever.status === 'fulfilled' ? lever.value : []),
      ...(rss.status === 'fulfilled' ? rss.value : []),
    ];

    // Deduplicate
    const seen = new Set();
    const unique = allJobs.filter(j => {
      if (seen.has(j.external_id)) return false;
      seen.add(j.external_id);
      return true;
    });

    console.log(`Total unique jobs scraped: ${unique.length}`);
    await saveJobs(unique);

    lastRun = new Date();
    const totalCount = await getJobCount();
    console.log(`Total jobs in database: ${totalCount}`);
  } catch (e) {
    console.error('Scraper error:', e.message);
  } finally {
    isRunning = false;
  }
}

// Run scraper every 30 minutes
function startScheduler() {
  console.log('Job scheduler started — runs every 30 minutes');

  // Run immediately on start
  runScraper();

  // Then every 30 minutes
  setInterval(() => runScraper(), 30 * 60 * 1000);
}

function getStatus() {
  return { isRunning, lastRun };
}

module.exports = { startScheduler, runScraper, getStatus };
