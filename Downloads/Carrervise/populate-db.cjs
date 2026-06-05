const { scrapeGreenhouse } = require('./server/scrapers/greenhouse.cjs');
const { scrapeLever } = require('./server/scrapers/lever.cjs');
const { scrapeRSS } = require('./server/scrapers/rss.cjs');
const { saveJobs, getJobCount } = require('./server/jobDatabase.cjs');

async function populate() {
  console.log('Starting database population...\n');
  
  const initialCount = await getJobCount();
  console.log(`Initial job count: ${initialCount}\n`);
  
  console.log('Scraping Greenhouse...');
  const greenhouse = await scrapeGreenhouse();
  console.log(`Greenhouse: ${greenhouse.length} jobs`);
  const savedGreenhouse = await saveJobs(greenhouse);
  console.log(`Saved ${savedGreenhouse} Greenhouse jobs\n`);
  
  console.log('Scraping RSS...');
  const rss = await scrapeRSS('software engineer');
  console.log(`RSS: ${rss.length} jobs`);
  const savedRSS = await saveJobs(rss);
  console.log(`Saved ${savedRSS} RSS jobs\n`);
  
  console.log('Scraping Lever...');
  const lever = await scrapeLever();
  console.log(`Lever: ${lever.length} jobs`);
  const savedLever = await saveJobs(lever);
  console.log(`Saved ${savedLever} Lever jobs\n`);
  
  const finalCount = await getJobCount();
  console.log(`\nFinal job count: ${finalCount}`);
  console.log(`Total jobs added: ${finalCount - initialCount}`);
}

populate().catch(console.error);
