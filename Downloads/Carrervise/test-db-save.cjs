const { saveJobs, getJobCount } = require('./server/jobDatabase.cjs');
const { scrapeGreenhouse } = require('./server/scrapers/greenhouse.cjs');

async function test() {
  console.log('Testing database save...');
  
  // First check current count
  const count = await getJobCount();
  console.log(`Current job count in database: ${count}`);
  
  // Scrape a small sample (just first company)
  console.log('\nScraping sample jobs...');
  const jobs = await scrapeGreenhouse();
  console.log(`Scraped ${jobs.length} jobs`);
  
  if (jobs.length > 0) {
    console.log('Sample job:', jobs[0]);
    
    // Try to save just first 5 jobs
    const sample = jobs.slice(0, 5);
    console.log(`\nAttempting to save ${sample.length} sample jobs...`);
    const saved = await saveJobs(sample);
    console.log(`Saved ${saved} jobs`);
    
    // Check count again
    const newCount = await getJobCount();
    console.log(`New job count in database: ${newCount}`);
  }
}

test().catch(console.error);
