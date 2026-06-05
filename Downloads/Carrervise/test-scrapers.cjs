const { scrapeGreenhouse } = require('./server/scrapers/greenhouse.cjs');
const { scrapeLever } = require('./server/scrapers/lever.cjs');
const { scrapeRSS } = require('./server/scrapers/rss.cjs');

async function test() {
  console.log('Testing Greenhouse scraper...');
  const greenhouse = await scrapeGreenhouse();
  console.log(`Greenhouse result: ${greenhouse.length} jobs`);
  
  console.log('\nTesting RSS scraper...');
  const rss = await scrapeRSS('software engineer');
  console.log(`RSS result: ${rss.length} jobs`);
  
  console.log('\nTesting Lever scraper...');
  const lever = await scrapeLever();
  console.log(`Lever result: ${lever.length} jobs`);
}

test().catch(console.error);
