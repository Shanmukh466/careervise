const COMPANIES = [
  'netflix', 'canva', 'zapier', 'asana', 'hubspot',
  'dbtlabs', 'braze', 'iterable', 'launchdarkly',
  'fullstory', 'heap', 'optimizely', 'mixpanel',
  'snyk', 'replit', 'contentful', 'substack',
  'lattice', 'clio', 'opendoor', 'skillshare',
  'intercom', 'zendesk', 'freshworks', 'drift',
  'gong', 'outreach', 'salesloft', 'clari',
  'figma', 'miro', 'notion', 'linear',
  'vercel', 'supabase', 'railway', 'render',
  'segment', 'amplitude', 'hotjar',
  'calm', 'headspace', 'noom',
  'coursera', 'udemy', 'masterclass',
  'turo', 'gopuff', 'doordash'
];

async function scrapeLever() {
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
            `https://api.lever.co/v0/postings/${company}?mode=json&state=published`,
            { signal: controller.signal }
          );
          clearTimeout(timeout);
          
          if (!res.ok) {
            console.log(`Lever ${company}: ${res.status}`);
            return [];
          }
          const jobs = await res.json();
          const mapped = (Array.isArray(jobs) ? jobs : []).map(j => ({
            external_id: `lever-${company}-${j.id}`,
            title: j.text || '',
            company: company.charAt(0).toUpperCase() + company.slice(1).replace(/-/g,' '),
            location: j.categories?.location || 'Remote',
            description: (j.descriptionPlain||'').slice(0,5000),
            apply_url: j.applyUrl || j.hostedUrl || '',
            posted_at: j.createdAt ? new Date(j.createdAt).toISOString() : new Date().toISOString(),
            source: 'Lever',
            job_type: j.categories?.commitment || 'Full time',
            salary_min: 0,
            salary_max: 0,
            tags: j.tags || [],
            scraped_at: new Date().toISOString()
          }));
          console.log(`Lever ${company}: ${mapped.length} jobs`);
          return mapped;
        } catch (e) {
          console.log(`Lever ${company} error: ${e.message}`);
          return [];
        }
      })
    );
    results.forEach(r => {
      if (r.status === 'fulfilled') allJobs.push(...r.value);
    });
  }
  console.log(`Lever: ${allJobs.length} jobs scraped`);
  return allJobs;
}

module.exports = { scrapeLever };
