console.log('Greenhouse scraper loaded - .cjs file');

const COMPANIES = [
  'airbnb','stripe','figma','notion','pinterest','reddit','coinbase',
  'dropbox','shopify','robinhood','airtable','brex','gusto','plaid',
  'ramp','rippling','benchling','lattice','datadog','mongodb','elastic',
  'hashicorp','confluent','gitlab','docker','grafana','sentry','postman',
  'twilio','cloudflare','fastly','netlify','pagerduty','affirm','klarna',
  'instacart','doordash','zendesk','freshworks','intercom','gong',
  'amplitude','heap','fullstory','launchdarkly','snyk','crowdstrike',
  'discord','loom','duolingo','coursera','masterclass','squarespace',
  'hootsuite','buffer','klaviyo','braze','hubspot','atlassian',
  'asana','miro','lucid','canva','figma','invision','zeplin',
  'segment','rudderstack','mixpanel','hotjar','optimizely',
  'dbtlabs','fivetran','airbyte','hightouch','census'
];

async function scrapeGreenhouse() {
  console.log('Greenhouse scrape function called');
  const allJobs = [];
  const batchSize = 15;

  for (let i = 0; i < COMPANIES.length; i += batchSize) {
    const batch = COMPANIES.slice(i, i + batchSize);
    const results = await Promise.allSettled(
      batch.map(async (company) => {
        try {
          const controller = new AbortController();
          const timeout = setTimeout(() => controller.abort(), 10000);
          
          const res = await fetch(
            `https://api.greenhouse.io/v1/boards/${company}/jobs?content=true`,
            { signal: controller.signal }
          );
          clearTimeout(timeout);
          
          if (!res.ok) {
            console.log(`Greenhouse ${company}: ${res.status}`);
            return [];
          }
          const data = await res.json();
          const jobs = (data.jobs || []).map(j => ({
            external_id: `greenhouse-${company}-${j.id}`,
            title: j.title || '',
            company: company.charAt(0).toUpperCase() + company.slice(1).replace(/-/g,' '),
            location: j.location?.name || 'Remote',
            description: (j.content||'').replace(/<[^>]*>/g,'').slice(0,5000),
            apply_url: j.absolute_url || '',
            posted_at: j.updated_at || new Date().toISOString(),
            source: 'Greenhouse',
            job_type: 'Full time',
            salary_min: 0,
            salary_max: 0,
            tags: [],
            scraped_at: new Date().toISOString()
          }));
          console.log(`Greenhouse ${company}: ${jobs.length} jobs`);
          return jobs;
        } catch (e) {
          console.log(`Greenhouse ${company} error: ${e.message}`);
          return [];
        }
      })
    );
    results.forEach(r => {
      if (r.status === 'fulfilled') allJobs.push(...r.value);
    });
  }
  console.log(`Greenhouse: ${allJobs.length} jobs scraped`);
  return allJobs;
}

module.exports = { scrapeGreenhouse };
